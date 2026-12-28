import { query, transaction, type DbRow, type Transaction } from './db'
import { getHubConfig } from './hubConfig'
import {
  validateOptionalBoolean,
  validateOptionalDictionaryId,
  validateProfileInput,
} from './inputValidation'
import { hasMinimumMatchingProfile } from './matchingProfile'
import { PolicyViolationError } from './hubPolicies'
import { withPublicIdOnCreate } from './publicId'
import type { SearchStatus, TrMember, TrProfile } from './types'
import { normalizeSkills } from './utils'

/** Row of the joined profile SELECT: pg returns int4 ids as numbers,
 *  the skills json_agg as an array of `{ tr_skills_id: { id, name } }`. */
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

/** Same shape Directus built from PROFILE_FIELDS: dictionaries expand to
 *  `{id, name}` (null FK -> null), skills to `[{ tr_skills_id: { id, name } }]`,
 *  `member` stays a flat id, `public_id` is not selected. */
const PROFILE_SELECT_SQL = `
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

const PROFILE_BY_MEMBER_SQL = `${PROFILE_SELECT_SQL} WHERE p.member = $1::int LIMIT 1`
const PROFILE_BY_ID_SQL = `${PROFILE_SELECT_SQL} WHERE p.id = $1::int LIMIT 1`

const UPDATE_PROFILE_SQL = `
  UPDATE tr_profiles
     SET member = $1, headline = $2, company = $3, role = $4, grade = $5,
         location = $6, work_format = $7, experience_years = $8, cv_url = $9,
         profile_url = $10, is_anonymous = $11, search_status = $12
   WHERE id = $13::int
   RETURNING id
`

const INSERT_PROFILE_SQL = `
  INSERT INTO tr_profiles
    (public_id, member, headline, company, role, grade, location, work_format,
     experience_years, cv_url, profile_url, is_anonymous, search_status)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
  RETURNING id
`

const normalizeProfile = (profile: TrProfile): TrProfile => ({
  ...profile,
  skills: normalizeSkills(profile.skills),
})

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

export type ProfileInput = {
  headline: string
  companyId?: string | null
  roleId?: string | null
  gradeId?: string | null
  locationId?: string | null
  workFormatId?: string | null
  skillIds?: string[]
  experienceYears?: number | null
  cvUrl?: string | null
  profileUrl?: string | null
  isAnonymous?: boolean
  searchStatus?: unknown
}

const hasMinimumProfile = (input: ProfileInput): boolean =>
  hasMinimumMatchingProfile({
    headline: input.headline,
    roleId: input.roleId,
    gradeId: input.gradeId,
    skillIds: input.skillIds,
  })

export const getProfileForMember = async (memberId: string): Promise<TrProfile | null> => {
  const rows = await query<ProfileJoinRow>(PROFILE_BY_MEMBER_SQL, [memberId])
  const row = rows[0]
  return row ? normalizeProfile(toTrProfile(row)) : null
}

/** Junction-INSERT идёт только по непустому skillIds: пустой список не трогает
 *  существующие строки junction. */
const syncSkillsInTransaction = async (
  tx: Transaction,
  profileId: string,
  skillIds: string[],
): Promise<void> => {
  if (skillIds.length === 0) {
    return
  }

  await tx.query('DELETE FROM tr_profiles_tr_skills WHERE tr_profiles_id = $1::int', [profileId])

  for (const skillId of skillIds) {
    await tx.query(
      'INSERT INTO tr_profiles_tr_skills (tr_profiles_id, tr_skills_id) VALUES ($1::int, $2::int)',
      [profileId, skillId],
    )
  }
}

export const upsertProfile = async (
  member: TrMember,
  input: ProfileInput,
): Promise<TrProfile> => {
  if (!hasMinimumProfile(input)) {
    throw new PolicyViolationError('Profile requires headline and at least one of role, grade, or skills')
  }

  const validated = validateProfileInput(input)
  const companyId = validateOptionalDictionaryId(input.companyId, 'companyId')
  const roleId = validateOptionalDictionaryId(input.roleId, 'roleId')
  const gradeId = validateOptionalDictionaryId(input.gradeId, 'gradeId')
  const locationId = validateOptionalDictionaryId(input.locationId, 'locationId')
  const workFormatId = validateOptionalDictionaryId(input.workFormatId, 'workFormatId')
  const isAnonymous = validateOptionalBoolean(input.isAnonymous, 'isAnonymous') ?? false
  const features = getHubConfig().features

  if (isAnonymous && !features.anonymousProfiles) {
    throw new PolicyViolationError('Anonymous profiles are disabled for this hub')
  }

  const existing = await getProfileForMember(member.id)
  const payload: Record<string, unknown> = {
    member: member.id,
    headline: validated.headline,
    company: companyId,
    role: roleId,
    grade: gradeId,
    location: locationId,
    work_format: workFormatId,
    experience_years: validated.experienceYears,
    cv_url: validated.cvUrl,
    profile_url: validated.profileUrl,
    is_anonymous: isAnonymous,
    search_status: validated.searchStatus ?? 'hired',
  }

  return transaction(async (tx) => {
    let createdOrUpdated: { id: number | string }[]
    if (existing) {
      createdOrUpdated = await tx.query<{ id: number | string }>(
        UPDATE_PROFILE_SQL,
        [...Object.values(payload), existing.id],
      )
    } else {
      createdOrUpdated = await tx.query<{ id: number | string }>(
        INSERT_PROFILE_SQL,
        [withPublicIdOnCreate(payload).public_id, ...Object.values(payload)],
      )
    }
    const written = createdOrUpdated[0]
    if (!written) {
      throw new Error(existing ? 'Profile update returned no id' : 'Profile insert returned no id')
    }
    const profileId = String(written.id)

    await syncSkillsInTransaction(tx, profileId, validated.skillIds)

    const rows = await tx.query<ProfileJoinRow>(PROFILE_BY_ID_SQL, [profileId])
    const row = rows[0]
    if (!row) {
      throw new Error('Profile not found after write')
    }
    return normalizeProfile(toTrProfile(row))
  })
}
