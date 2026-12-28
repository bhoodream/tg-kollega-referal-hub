import { readMatchingProfileInput } from './matchingProfile'
import {
  EMPTY_MATCHED_FIELDS,
  scoreOpportunityMatch,
} from './opportunityMatch'
import { getOpportunity } from './opportunityService'
import { listLatestRequestStatusByOpportunityForCandidate } from './referralService'
import type { ReferralRequestStatus, TrMember, TrOpportunity, TrProfile } from './types'
import { resolveRelationId, sameRelationId } from './relationId'

export type OpportunityDetailForViewer = TrOpportunity & {
  isOwner: boolean
  matchScore: number
  matchedFields: typeof EMPTY_MATCHED_FIELDS
  matchedSkillIds: string[]
  myRequestStatus: ReferralRequestStatus | null
}

export const getOpportunityForViewer = async (
  viewer: TrMember,
  viewerProfile: TrProfile | null,
  publicId: string,
): Promise<OpportunityDetailForViewer | null> => {
  const opportunity = await getOpportunity(publicId)
  const referrerId = resolveRelationId(opportunity.referrer)
  const isOwner = sameRelationId(referrerId, viewer.id)

  if (!isOwner && opportunity.status !== 'published') {
    return null
  }

  let matchScore = 0
  let matchedFields = EMPTY_MATCHED_FIELDS
  let matchedSkillIds: string[] = []

  if (!isOwner && viewerProfile) {
    const match = scoreOpportunityMatch(readMatchingProfileInput(viewerProfile), opportunity)
    matchScore = match.score
    matchedFields = match.matchedFields
    matchedSkillIds = match.matchedSkillIds
  }

  let myRequestStatus: ReferralRequestStatus | null = null
  if (!isOwner) {
    const requestStatuses = await listLatestRequestStatusByOpportunityForCandidate(viewer.id)
    myRequestStatus =
      requestStatuses[String(opportunity.public_id ?? opportunity.id)] ?? null
  }

  return {
    ...opportunity,
    isOwner,
    matchScore,
    matchedFields,
    matchedSkillIds,
    myRequestStatus,
  }
}
