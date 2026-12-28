import { redactAnonymousProfile } from './anonymousProfile'
import { query, type DbRow } from './db'
import { countFeedbackAboutMembers, listFeedbackAboutMember } from './memberDirectoryFeedback'
import { countMembersWithDonations, readMemberDonationMonthTotals } from './memberDirectoryDonations'
import { countPublishedOpportunitiesByReferrers } from './memberDirectoryOpportunities'
import { resolveMemberDirectoryPhotoUrl } from './memberDirectoryPhoto'
import { MAX_LIST_FETCH, type PaginatedResult, toPaginatedResult } from './listPagination'
import { listOpportunities } from './opportunityService'
import { resolveInternalIdOrThrow } from './publicId'
import {
  buildMemberDetailOpportunityCards,
  readMemberDetailMatchProfile,
} from './memberDetailOpportunities'
import { getProfileForMember } from './profileService'
import {
  serializeMember,
  serializeProfile,
  serializeReferralFeedback,
} from './serializeClientEntity'
import type {
  ClientMember,
  ClientProfile,
  MemberDetailEntry,
  MemberDirectoryEntry,
  SearchStatus,
  TrMember,
  TrProfile,
} from './types'
import { normalizeSkills } from './utils'
import { resolveRelationId } from './relationId'

const memberFields = [
  'id',
  'public_id',
  'telegram_id',
  'telegram_username',
  'display_name',
  'role',
  'role_changed_at',
  'is_active',
  'photo_url',
  'date_created',
] as const

const ACTIVE_MEMBERS_WHERE = 'WHERE is_active = true OR is_active IS NULL'
const MEMBER_LIST_SQL = `SELECT ${memberFields.join(', ')} FROM tr_members ${ACTIVE_MEMBERS_WHERE} ORDER BY display_name, id LIMIT $1 OFFSET $2`
const MEMBER_COUNT_SQL = `SELECT COUNT(*) AS count FROM tr_members ${ACTIVE_MEMBERS_WHERE}`
const MEMBER_BY_ID_SQL = `SELECT ${memberFields.join(', ')} FROM tr_members WHERE id = $1::int LIMIT 1`

/** Row of the joined profile SELECT: same shape the profileService SELECT builds
 *  (dictionaries as `{id, name}` aliases, skills as json_agg), plus `public_id`
 *  — the directory list needs the profile public id. */
type DirectoryProfileRow = DbRow & {
  id: number | string
  public_id: number | string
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

/** Same joined shape as profileService, filtered by a batch of member ids. */
const PROFILE_LIST_SQL = `
  SELECT
    p.id,
    p.public_id,
    p.member,
    p.headline,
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
  WHERE p.member = ANY($1::int[])
`

const normalizeMember = (member: TrMember): TrMember => ({
  ...member,
  id: String(member.id),
  telegram_id: Number(member.telegram_id),
})

const normalizeProfile = (profile: TrProfile): TrProfile => ({
  ...profile,
  skills: normalizeSkills(profile.skills),
})

const toDictionary = (
  id: number | string | null | undefined,
  name: string | null | undefined,
): { id: string; name: string } | null =>
  id == null ? null : { id: String(id), name: name ?? String(id) }

const toDirectoryProfile = (row: DirectoryProfileRow): TrProfile => ({
  id: String(row.id),
  public_id: String(row.public_id),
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

const toDirectoryMember = (member: TrMember): ClientMember => {
  const clientMember = serializeMember(member)
  const { photo_url: _photoUrl, ...rest } = clientMember as ClientMember & {
    photo_url?: string | null
  }
  return rest
}

const toDirectoryEntry = (
  member: TrMember,
  profile: TrProfile | null,
  feedbackCount = 0,
  publishedOpportunityCount = 0,
  hasDonations = false,
): MemberDirectoryEntry => {
  const redactedProfile = profile ? redactAnonymousProfile(normalizeProfile(profile)) : null
  const serializedProfile = redactedProfile ? serializeProfile(redactedProfile) : null

  return {
    member: toDirectoryMember(member),
    profile: serializedProfile,
    photoUrl: resolveMemberDirectoryPhotoUrl(member, redactedProfile),
    hasCvFile: Boolean(redactedProfile?.cv_url?.trim()),
    feedbackCount,
    publishedOpportunityCount,
    hasDonations,
  }
}

const loadProfilesByMemberIds = async (memberIds: string[]): Promise<Map<string, TrProfile>> => {
  if (memberIds.length === 0) {
    return new Map()
  }

  const rows = await query<DirectoryProfileRow>(PROFILE_LIST_SQL, [memberIds.map(Number)])

  const profileByMemberId = new Map<string, TrProfile>()
  for (const row of rows) {
    const profile = normalizeProfile(toDirectoryProfile(row))
    const memberId = resolveRelationId(profile.member)
    if (memberId) {
      profileByMemberId.set(memberId, profile)
    }
  }

  return profileByMemberId
}

export const listMembersDirectory = async (options: {
  page: number
  pageSize: number
}): Promise<PaginatedResult<MemberDirectoryEntry>> => {
  const [memberRows, countRows] = await Promise.all([
    query<TrMember>(MEMBER_LIST_SQL, [options.pageSize, (options.page - 1) * options.pageSize]),
    query<{ count: string | number }>(MEMBER_COUNT_SQL, []),
  ])

  const members = memberRows.map(normalizeMember)
  const total = Number(countRows[0]?.count ?? 0)
  const memberIds = members.map((item) => String(item.id))
  const profileByMemberId = await loadProfilesByMemberIds(memberIds)
  const [feedbackCounts, publishedOpportunityCounts, donationMemberIds] = await Promise.all([
    countFeedbackAboutMembers(memberIds),
    countPublishedOpportunitiesByReferrers(memberIds),
    countMembersWithDonations(memberIds),
  ])

  return toPaginatedResult(
    members.map((member) => {
      const memberId = String(member.id)
      return toDirectoryEntry(
        member,
        profileByMemberId.get(memberId) ?? null,
        feedbackCounts.get(memberId) ?? 0,
        publishedOpportunityCounts.get(memberId) ?? 0,
        donationMemberIds.has(memberId),
      )
    }),
    total,
    options.page,
    options.pageSize,
  )
}

export const getMemberDirectoryEntry = async (
  publicId: string,
): Promise<MemberDirectoryEntry | null> => {
  const internalId = await resolveInternalIdOrThrow('tr_members', publicId)
  const rows = await query<TrMember>(MEMBER_BY_ID_SQL, [Number(internalId)])
  const memberRow = rows[0]
  if (!memberRow) {
    throw new Error('Not found')
  }

  const member = normalizeMember(memberRow)
  if (member.is_active === false) {
    return null
  }

  const profile = await getProfileForMember(internalId)
  const donationMemberIds = await countMembersWithDonations([internalId])

  return toDirectoryEntry(member, profile, 0, 0, donationMemberIds.has(internalId))
}

export const getMemberDetailEntry = async (
  publicId: string,
  viewer: TrMember,
  viewerProfile: TrProfile | null,
): Promise<MemberDetailEntry | null> => {
  const entry = await getMemberDirectoryEntry(publicId)
  if (!entry) {
    return null
  }

  const internalId = await resolveInternalIdOrThrow('tr_members', publicId)
  const matchProfile = readMemberDetailMatchProfile(viewer, viewerProfile, internalId)
  const { items } = await listOpportunities({
    referrerId: internalId,
    status: 'published',
    matchProfile,
    page: 1,
    pageSize: MAX_LIST_FETCH,
  })
  const feedbackItems = await listFeedbackAboutMember(internalId)
  const donationTotals = await readMemberDonationMonthTotals(internalId)
  const opportunities = await buildMemberDetailOpportunityCards(
    viewer,
    viewerProfile,
    items,
    publicId,
  )

  return {
    ...entry,
    opportunities,
    feedback: feedbackItems.map(serializeReferralFeedback),
    donationMonthRubTotal: donationTotals.rubTotal,
    donationMonthStarsTotal: donationTotals.starsTotal,
    donationPeriodLabel: donationTotals.periodLabel,
  }
}
