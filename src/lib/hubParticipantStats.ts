import { query, type DbRow } from './db'
import { resolveDonationMonthRange } from './donationPeriod'
import type { DonationTotals } from './formatDonationTotals'
import { resolveMonthlyGoalProgress } from './supportMonthlyGoal'
import { getSupportConfig } from './supportConfig'
import { hasMinimumMatchingProfile, readMatchingProfileInput } from './matchingProfile'
import { getHubDonationTotals, getMemberDonationTotals } from './supportDonationStore'
import type { DictionaryItem, SearchStatus, TrOpportunity, TrProfile } from './types'
import { normalizeSkills } from './utils'
import { resolveRelationId, type RelationRef } from './relationId'

export type HubStatBreakdownItem = {
  id: string
  label: string
  hint?: string
}

export type HubStatsBreakdown = {
  companies: HubStatBreakdownItem[]
  roles: HubStatBreakdownItem[]
  skills: HubStatBreakdownItem[]
  grades: HubStatBreakdownItem[]
}

export type HubParticipantStats = {
  companiesTotal: number
  companiesWithRefs: number
  roles: number
  skills: number
  grades: number
  donationsStars: number
  myDonationsStars: number
  donationPeriodLabel: string
  monthlyGoalStars: number
  monthlyStarsCollected: number
  monthlyStarsPercent: number
  breakdown: HubStatsBreakdown
}

const isPublishedProfile = (profile: TrProfile): boolean =>
  hasMinimumMatchingProfile(readMatchingProfileInput(profile))

const collectDistinctIds = (values: Array<string | null | undefined>): number => {
  const ids = new Set<string>()
  for (const value of values) {
    if (value) {
      ids.add(value)
    }
  }
  return ids.size
}

const readRelationEntry = (
  value: RelationRef<DictionaryItem> | null | undefined,
): HubStatBreakdownItem | null => {
  const id = resolveRelationId(value)
  if (!id) {
    return null
  }

  if (typeof value === 'object' && value && 'name' in value && typeof value.name === 'string') {
    return { id, label: value.name }
  }

  return { id, label: id }
}

const sortBreakdown = (items: HubStatBreakdownItem[]): HubStatBreakdownItem[] =>
  [...items].sort((left, right) => left.label.localeCompare(right.label, 'ru'))

const buildDistinctBreakdown = (
  items: Array<HubStatBreakdownItem | null>,
): HubStatBreakdownItem[] => {
  const byId = new Map<string, HubStatBreakdownItem>()
  for (const item of items) {
    if (item) {
      byId.set(item.id, item)
    }
  }
  return sortBreakdown([...byId.values()])
}

const buildCompanyBreakdown = (
  profiles: TrProfile[],
  opportunities: TrOpportunity[],
): HubStatBreakdownItem[] => {
  const companies = new Map<string, { label: string; hasRefs: boolean }>()

  const upsertCompany = (entry: HubStatBreakdownItem | null, hasRefs = false) => {
    if (!entry) {
      return
    }
    const existing = companies.get(entry.id)
    companies.set(entry.id, {
      label: entry.label,
      hasRefs: existing?.hasRefs || hasRefs,
    })
  }

  for (const profile of profiles) {
    upsertCompany(readRelationEntry(profile.company))
  }

  for (const opportunity of opportunities) {
    upsertCompany(readRelationEntry(opportunity.company), opportunity.status === 'published')
  }

  return sortBreakdown(
    [...companies.entries()].map(([id, company]) => ({
      id,
      label: company.label,
      hint: company.hasRefs ? 'с рефами' : undefined,
    })),
  )
}

/** Joined profile row as node-pg returns it: int4 ids stay numbers, the skills
 *  json_agg comes as `[{ tr_skills_id: { id, name } }]` (null when empty). */
type ProfileJoinRow = DbRow & {
  id: number | string
  member: number | string
  headline: string
  experience_years: number | null
  cv_url: string | null
  profile_url: string | null
  is_anonymous: boolean
  search_status: string
  company_id: number | string | null
  company_name: string | null
  role_id: number | string | null
  role_name: string | null
  grade_id: number | string | null
  grade_name: string | null
  location_id: number | string | null
  location_name: string | null
  work_format_id: number | string | null
  work_format_name: string | null
  skills: { tr_skills_id: { id: number | string; name: string } }[] | null
}
/** Same joined shape Task 3 reads one profile with — ровно поля былого
 *  PROFILE_FIELDS (словари → `{id, name}`, скиллы → m2m-шейп), без LIMIT
 *  (раньше limit: -1). */
const ALL_PROFILES_SQL = `
  SELECT
    p.id,
    p.headline,
    p.member,
    p.experience_years,
    p.cv_url,
    p.profile_url,
    p.is_anonymous,
    p.search_status,
    company.id AS company_id,
    company.name AS company_name,
    "role".id AS role_id,
    "role".name AS role_name,
    grade.id AS grade_id,
    grade.name AS grade_name,
    location.id AS location_id,
    location.name AS location_name,
    work_format.id AS work_format_id,
    work_format.name AS work_format_name,
    profile_skills.skills AS skills
  FROM tr_profiles p
  LEFT JOIN tr_companies company ON company.id = p.company
  LEFT JOIN tr_roles "role" ON "role".id = p.role
  LEFT JOIN tr_grades grade ON grade.id = p.grade
  LEFT JOIN tr_locations location ON location.id = p.location
  LEFT JOIN tr_work_formats work_format ON work_format.id = p.work_format
  LEFT JOIN LATERAL (
    SELECT json_agg(
             json_build_object('tr_skills_id', json_build_object('id', s.id, 'name', s.name))
           ) FILTER (WHERE s.id IS NOT NULL) AS skills
      FROM tr_profiles_tr_skills pts
      JOIN tr_skills s ON s.id = pts.tr_skills_id
     WHERE pts.tr_profiles_id = p.id
  ) profile_skills ON TRUE
`
type OpportunityCompanyRow = DbRow & {
  status: string
  company_id: number | string | null
  company_name: string | null
}
/** Ровно поля былого field-list (`company`, `company.id`, `company.name`,
 *  `status`): компания → `{id, name}`, реферер — только активный (is_active = true). */
const REFERRER_OPPORTUNITIES_SQL = `
  SELECT o.status, company.id AS company_id, company.name AS company_name
  FROM tr_opportunities o
  LEFT JOIN tr_companies company ON company.id = o.company
  WHERE o.referrer IN (
    SELECT id FROM tr_members WHERE is_active = true
  )
`
const toDictionary = (
  id: number | string | null | undefined,
  name: string | null | undefined,
): { id: string; name: string } | null =>
  id == null ? null : { id: String(id), name: name ?? String(id) }
const toTrProfile = (row: ProfileJoinRow): TrProfile => ({
  id: String(row.id),
  member: String(row.member),
  headline: row.headline,
  company: toDictionary(row.company_id, row.company_name),
  role: toDictionary(row.role_id, row.role_name),
  grade: toDictionary(row.grade_id, row.grade_name),
  location: toDictionary(row.location_id, row.location_name),
  work_format: toDictionary(row.work_format_id, row.work_format_name),
  skills: (row.skills ?? []).map((skill) => ({
    tr_skills_id: {
      id: String(skill.tr_skills_id.id),
      name: skill.tr_skills_id.name,
    },
  })),
  experience_years: row.experience_years,
  cv_url: row.cv_url,
  profile_url: row.profile_url,
  is_anonymous: row.is_anonymous,
  search_status: row.search_status as SearchStatus,
})
const readPublishedProfiles = async (): Promise<TrProfile[]> => {
  const rows = await query<ProfileJoinRow>(ALL_PROFILES_SQL)
  return rows.map(toTrProfile).filter(isPublishedProfile)
}
const readReferrerOpportunities = async (): Promise<TrOpportunity[]> => {
  const rows = await query<OpportunityCompanyRow>(REFERRER_OPPORTUNITIES_SQL)
  return rows.map(
    (row): TrOpportunity =>
      ({
        company: toDictionary(row.company_id, row.company_name),
        status: row.status,
      }) as TrOpportunity,
  )
}

export const buildHubParticipantStats = async (memberId: string): Promise<HubParticipantStats> => {
  const [profiles, opportunities, hubDonations, myDonations] = await Promise.all([
    readPublishedProfiles(),
    readReferrerOpportunities(),
    getHubDonationTotals(),
    getMemberDonationTotals(memberId),
  ])

  const profileCompanyIds = profiles
    .map((profile) => resolveRelationId(profile.company))
    .filter((value): value is string => Boolean(value))

  const publishedCompanyIds = opportunities
    .filter((opportunity) => opportunity.status === 'published')
    .map((opportunity) => resolveRelationId(opportunity.company))
    .filter((value): value is string => Boolean(value))

  const allCompanyIds = [
    ...profileCompanyIds,
    ...opportunities.map((opportunity) => resolveRelationId(opportunity.company)).filter(Boolean),
  ]
  const publishedCompanyIdSet = new Set(publishedCompanyIds)
  const unionCompanyIds = new Set(allCompanyIds.filter((value): value is string => Boolean(value)))

  const breakdown: HubStatsBreakdown = {
    companies: buildCompanyBreakdown(profiles, opportunities),
    roles: buildDistinctBreakdown(profiles.map((profile) => readRelationEntry(profile.role))),
    skills: buildDistinctBreakdown(
      profiles.flatMap((profile) =>
        normalizeSkills(profile.skills).map((skill) => readRelationEntry(skill)),
      ),
    ),
    grades: buildDistinctBreakdown(profiles.map((profile) => readRelationEntry(profile.grade))),
  }

  const donationPeriodLabel = resolveDonationMonthRange().label
  const monthlyProgress = resolveMonthlyGoalProgress({
    starsTotal: hubDonations.starsTotal,
    goalStars: getSupportConfig().monthlyGoalStars,
    periodLabel: donationPeriodLabel,
  })
  const monthlyStarsCollected =
    monthlyProgress?.starsCollected ?? Math.max(0, Math.round(hubDonations.starsTotal))

  return {
    companiesTotal: unionCompanyIds.size,
    companiesWithRefs: [...unionCompanyIds].filter((id) => publishedCompanyIdSet.has(id)).length,
    roles: collectDistinctIds(profiles.map((profile) => resolveRelationId(profile.role))),
    skills: collectDistinctIds(
      profiles.flatMap((profile) => normalizeSkills(profile.skills).map((skill) => skill.id)),
    ),
    grades: collectDistinctIds(profiles.map((profile) => resolveRelationId(profile.grade))),
    donationsStars: hubDonations.starsTotal,
    myDonationsStars: myDonations.starsTotal,
    donationPeriodLabel,
    monthlyGoalStars: monthlyProgress?.goalStars ?? 0,
    monthlyStarsCollected,
    monthlyStarsPercent: monthlyProgress?.starsPercent ?? 0,
    breakdown,
  }
}

export const readMemberDonationMonthTotals = async (
  memberId: string,
): Promise<DonationTotals & { periodLabel: string }> => getMemberDonationTotals(memberId)
