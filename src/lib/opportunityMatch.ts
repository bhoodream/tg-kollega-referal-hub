import type { MatchingProfileInput } from './matchingProfile'
import type { TrOpportunity } from './types'
import { countSkillOverlap, normalizeSkills, resolveSkillIds } from './utils'
import { resolveRelationId } from './relationId'

export type OpportunityMatchedFields = {
  role: boolean
  grade: boolean
  location: boolean
  workFormat: boolean
}

export const EMPTY_MATCHED_FIELDS: OpportunityMatchedFields = {
  role: false,
  grade: false,
  location: false,
  workFormat: false,
}

export type OpportunityMatchResult = {
  score: number
  matchedFields: OpportunityMatchedFields
  matchedSkillIds: string[]
}

export type ScoredOpportunity = TrOpportunity & {
  matchScore: number
  matchedFields: OpportunityMatchedFields
  matchedSkillIds: string[]
}

export const scoreOpportunityMatch = (
  profile: MatchingProfileInput,
  opportunity: TrOpportunity,
): OpportunityMatchResult => {
  const matchedFields: OpportunityMatchedFields = {
    role: false,
    grade: false,
    location: false,
    workFormat: false,
  }
  let score = 0

  const opportunityRoleId = resolveRelationId(opportunity.role)
  if (opportunityRoleId && profile.roleId && opportunityRoleId === profile.roleId) {
    score += 1
    matchedFields.role = true
  }

  const opportunityGradeId = resolveRelationId(opportunity.grade)
  if (opportunityGradeId && profile.gradeId && opportunityGradeId === profile.gradeId) {
    score += 1
    matchedFields.grade = true
  }

  const opportunityLocationId = resolveRelationId(opportunity.location)
  if (
    opportunityLocationId &&
    profile.locationId &&
    opportunityLocationId === profile.locationId
  ) {
    score += 1
    matchedFields.location = true
  }

  const opportunityWorkFormatId = resolveRelationId(opportunity.work_format)
  if (
    opportunityWorkFormatId &&
    profile.workFormatId &&
    opportunityWorkFormatId === profile.workFormatId
  ) {
    score += 1
    matchedFields.workFormat = true
  }

  const profileSkillIds = profile.skillIds ?? []
  const opportunitySkillIds = resolveSkillIds(opportunity.skills)
  const profileSkillSet = new Set(profileSkillIds)
  const matchedSkillIds = normalizeSkills(opportunity.skills)
    .filter((skill) => profileSkillSet.has(skill.id))
    .map((skill) => skill.id)
  const overlapCount = countSkillOverlap(profileSkillIds, opportunitySkillIds)
  if (overlapCount > 0) {
    score += overlapCount
  }

  return { score, matchedFields, matchedSkillIds }
}

export const attachOpportunityMatches = (
  profile: MatchingProfileInput,
  items: TrOpportunity[],
): ScoredOpportunity[] =>
  items.map((item) => {
    const match = scoreOpportunityMatch(profile, item)
    return {
      ...item,
      matchScore: match.score,
      matchedFields: match.matchedFields,
      matchedSkillIds: match.matchedSkillIds,
    }
  })

export const sortOpportunitiesByMatch = <T extends { matchScore: number; date_created?: string | null }>(
  items: T[],
): T[] =>
  [...items].sort((left, right) => {
    if (right.matchScore !== left.matchScore) {
      return right.matchScore - left.matchScore
    }

    const leftDate = left.date_created ?? ''
    const rightDate = right.date_created ?? ''
    return rightDate.localeCompare(leftDate)
  })
