import type { AppPerspective } from '../hooks/useAppPerspective'
import type { AppTab } from './constants'
import { hasMatchingProfileData } from './matchingProfile'
import { collectReviewedRequestIds } from './feedbackMeta'
import { hasRelationId } from './relationId'
import type {
  MemberRole,
  ReferralRequestStatus,
  TrProfile,
  TrReferralFeedback,
  TrReferralRequest,
} from './types'

const INCOMING_ACTION_STATUSES = new Set<ReferralRequestStatus>(['new', 'seen'])
const OUTGOING_ACTION_STATUSES = new Set<ReferralRequestStatus>(['referred'])

export const isRequestActionNeeded = (
  request: TrReferralRequest,
  perspective: AppPerspective,
): boolean => {
  if (perspective === 'referrer') {
    return INCOMING_ACTION_STATUSES.has(request.status)
  }
  return OUTGOING_ACTION_STATUSES.has(request.status)
}

export const requestsNeedingAction = (
  incomingItems: TrReferralRequest[],
  outgoingItems: TrReferralRequest[],
  perspective: AppPerspective,
): TrReferralRequest[] => {
  const items = perspective === 'referrer' ? incomingItems : outgoingItems
  return items.filter((item) => isRequestActionNeeded(item, perspective))
}

export const countIncomingActionNeeded = (items: TrReferralRequest[]): number =>
  items.filter((item) => isRequestActionNeeded(item, 'referrer')).length

export const countOutgoingActionNeeded = (items: TrReferralRequest[]): number =>
  items.filter((item) => isRequestActionNeeded(item, 'candidate')).length

export const listComposeEligibleRequests = (
  eligible: TrReferralRequest[],
  authored: TrReferralFeedback[],
): TrReferralRequest[] => {
  const reviewed = collectReviewedRequestIds(authored)
  return eligible.filter((request) => !hasRelationId(reviewed, request.id))
}

export const countComposeEligibleFeedback = (
  eligible: TrReferralRequest[],
  authored: TrReferralFeedback[],
): number => listComposeEligibleRequests(eligible, authored).length

export const countProfileActionNeeded = (
  perspective: AppPerspective,
  memberRole: MemberRole | undefined,
  profile: TrProfile | null | undefined,
): number => {
  if (perspective === 'referrer' || memberRole === 'referrer' || memberRole === undefined) {
    return 0
  }
  if (profile === undefined) {
    return 0
  }
  return hasMatchingProfileData(profile) ? 0 : 1
}

export const countHomeHighlightedItems = (input: TabActionCountsInput): number => {
  const urgentCount = requestsNeedingAction(
    input.incomingItems,
    input.outgoingItems,
    input.perspective,
  ).length
  const profileCount = countProfileActionNeeded(
    input.perspective,
    input.memberRole,
    input.profile,
  )
  const composeCount = countComposeEligibleFeedback(
    input.eligibleRequests,
    input.authoredFeedback,
  )

  return urgentCount + profileCount + composeCount
}

export const sortRequestsByActionNeeded = (
  items: TrReferralRequest[],
  perspective: AppPerspective,
): TrReferralRequest[] =>
  [...items].sort((left, right) => {
    const leftAction = isRequestActionNeeded(left, perspective)
    const rightAction = isRequestActionNeeded(right, perspective)
    if (leftAction === rightAction) {
      return 0
    }
    return leftAction ? -1 : 1
  })

export type TabActionCountsInput = {
  perspective: AppPerspective
  memberRole?: MemberRole
  profile?: TrProfile | null
  incomingItems: TrReferralRequest[]
  outgoingItems: TrReferralRequest[]
  eligibleRequests: TrReferralRequest[]
  authoredFeedback: TrReferralFeedback[]
}

export const resolveTabActionBadges = (
  input: TabActionCountsInput,
): Partial<Record<AppTab, number>> => {
  const badges: Partial<Record<AppTab, number>> = {}
  const homeCount = countHomeHighlightedItems(input)

  if (homeCount > 0) {
    badges.home = homeCount
  }

  const requestsCount = requestsNeedingAction(
    input.incomingItems,
    input.outgoingItems,
    input.perspective,
  ).length

  if (requestsCount > 0) {
    badges.requests = requestsCount
  }

  return badges
}
