import type { PaginatedResult } from './listPagination'
import {
  serializeMember,
  serializeOpportunity,
  serializeOpportunityListItem,
  serializeProfile,
  serializeReferralFeedback,
  serializeReferralRequest,
} from './serializeClientEntity'
import type {
  ClientMember,
  ClientOpportunity,
  ClientProfile,
  ClientReferralFeedback,
  ClientReferralRequest,
  TrMember,
  TrOpportunity,
  TrProfile,
  TrReferralFeedback,
  TrReferralRequest,
} from './types'

export const serializePaginatedOpportunities = <
  T extends TrOpportunity & Record<string, unknown>,
>(
  result: PaginatedResult<T>,
): PaginatedResult<Omit<T, 'public_id'> & { id: string }> => ({
  ...result,
  items: result.items.map((item) => serializeOpportunityListItem(item)),
})

export const serializePaginatedRequests = (
  result: PaginatedResult<TrReferralRequest>,
): PaginatedResult<ClientReferralRequest> => ({
  ...result,
  items: result.items.map((item) => serializeReferralRequest(item)),
})

export const serializePaginatedFeedback = (
  result: PaginatedResult<TrReferralFeedback>,
): PaginatedResult<ClientReferralFeedback> => ({
  ...result,
  items: result.items.map((item) => serializeReferralFeedback(item)),
})

export const serializeRequestList = (requests: TrReferralRequest[]): ClientReferralRequest[] =>
  requests.map((item) => serializeReferralRequest(item))

export const serializeMemberResponse = (member: TrMember): ClientMember => serializeMember(member)

export const serializeProfileResponse = (profile: TrProfile): ClientProfile => serializeProfile(profile)

export const serializeOpportunityResponse = (item: TrOpportunity): ClientOpportunity =>
  serializeOpportunity(item)

export const serializeReferralRequestResponse = (item: TrReferralRequest): ClientReferralRequest =>
  serializeReferralRequest(item)

export const serializeReferralFeedbackResponse = (item: TrReferralFeedback): ClientReferralFeedback =>
  serializeReferralFeedback(item)
