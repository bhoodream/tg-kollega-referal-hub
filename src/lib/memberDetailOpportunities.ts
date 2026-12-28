import { readMatchingProfileInput, type MatchingProfileInput } from './matchingProfile'
import type { OpportunityCard } from './opportunityCardModel'
import { EMPTY_MATCHED_FIELDS } from './opportunityMatch'
import { listLatestRequestStatusByOpportunityForCandidate } from './referralService'
import { serializeOpportunity } from './serializeClientEntity'
import type { ReferralRequestStatus, TrMember, TrOpportunity, TrProfile } from './types'
import { sameRelationId } from './relationId'

type MatchedOpportunity = TrOpportunity & {
  matchScore: number
  matchedFields: typeof EMPTY_MATCHED_FIELDS
  matchedSkillIds: string[]
}

export const readMemberDetailMatchProfile = (
  viewer: TrMember,
  viewerProfile: TrProfile | null,
  profileMemberId: string,
): MatchingProfileInput | undefined => {
  if (sameRelationId(viewer.id, profileMemberId) || !viewerProfile) {
    return undefined
  }
  return readMatchingProfileInput(viewerProfile)
}

export const toMemberDetailOpportunityCard = (
  item: MatchedOpportunity,
  requestStatus: ReferralRequestStatus | null,
): OpportunityCard => {
  const card = serializeOpportunity(item) as OpportunityCard

  return {
    ...card,
    ...(item.matchScore > 0
      ? {
          matchScore: item.matchScore,
          matchedFields: item.matchedFields,
          matchedSkillIds: item.matchedSkillIds,
        }
      : {}),
    myRequestStatus: requestStatus,
  }
}

export const buildMemberDetailOpportunityCards = async (
  viewer: TrMember,
  viewerProfile: TrProfile | null,
  items: MatchedOpportunity[],
  profileMemberId: string,
): Promise<OpportunityCard[]> => {
  const viewerMemberId = viewer.public_id ?? viewer.id
  const isOwnProfile = sameRelationId(viewerMemberId, profileMemberId)

  const requestStatuses = isOwnProfile
    ? {}
    : await listLatestRequestStatusByOpportunityForCandidate(viewer.id)

  return items.map((item) => {
    const publicId = String(item.public_id ?? item.id)
    const requestStatus = isOwnProfile ? null : (requestStatuses[publicId] ?? null)
    return toMemberDetailOpportunityCard(item, requestStatus)
  })
}
