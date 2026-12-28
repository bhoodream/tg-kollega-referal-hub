import type { TrProfile } from './types'
import { normalizeSkills } from './utils'
import { resolveRelationId } from './relationId'

export type MatchingProfileInput = {
  headline: string
  roleId?: string | null
  gradeId?: string | null
  locationId?: string | null
  workFormatId?: string | null
  skillIds?: string[]
}

export const hasMinimumMatchingProfile = (input: MatchingProfileInput): boolean => {
  if (!input.headline.trim()) {
    return false
  }
  return Boolean(
    input.roleId || input.gradeId || (input.skillIds && input.skillIds.length > 0),
  )
}

export const readMatchingProfileInput = (profile: TrProfile): MatchingProfileInput => ({
  headline: profile.headline,
  roleId: resolveRelationId(profile.role),
  gradeId: resolveRelationId(profile.grade),
  locationId: resolveRelationId(profile.location),
  workFormatId: resolveRelationId(profile.work_format),
  skillIds: normalizeSkills(profile.skills).map((skill) => skill.id),
})

export const hasMatchingProfileData = (profile: TrProfile | null | undefined): boolean =>
  profile ? hasMinimumMatchingProfile(readMatchingProfileInput(profile)) : false
