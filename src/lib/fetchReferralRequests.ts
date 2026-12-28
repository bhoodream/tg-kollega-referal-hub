import { apiFetch, ApiClientError } from './apiClient'
import { MAX_LIST_FETCH, type PaginatedResult } from './listPagination'
import type { ReferralRequestStatus, TrReferralRequest } from './types'

export type ReferralRequestDirection = 'incoming' | 'outgoing'

export type ReferralRequestLookupResult = {
  item: TrReferralRequest
  direction: ReferralRequestDirection
}

export const fetchReferralRequestsList = async (
  direction: ReferralRequestDirection,
): Promise<PaginatedResult<TrReferralRequest>> => {
  const pageKey = direction === 'incoming' ? 'incomingPage' : 'outgoingPage'
  const data = await apiFetch<{
    incoming: PaginatedResult<TrReferralRequest>
    outgoing: PaginatedResult<TrReferralRequest>
  }>(`/api/referral-requests?${pageKey}=1&pageSize=${MAX_LIST_FETCH}`)
  return direction === 'incoming' ? data.incoming : data.outgoing
}

export const fetchReferralRequestLookup = async (
  id: string,
): Promise<ReferralRequestLookupResult | null> => {
  try {
    return await apiFetch<ReferralRequestLookupResult>(
      `/api/referral-requests?id=${encodeURIComponent(id)}`,
    )
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      return null
    }
    throw error
  }
}

export const fetchReferralRequestById = async (
  direction: ReferralRequestDirection,
  id: string,
): Promise<TrReferralRequest | null> => {
  const found = await fetchReferralRequestLookup(id)
  if (!found || found.direction !== direction) {
    return null
  }
  return found.item
}

export const updateReferralRequestStatus = async (
  id: string,
  status: ReferralRequestStatus,
) => {
  await apiFetch('/api/referral-requests', {
    method: 'PATCH',
    body: { id, status },
  })
}

export const createReferralRequest = async (opportunityId: string, message: string) => {
  const data = await apiFetch<{ item: TrReferralRequest }>('/api/referral-requests', {
    method: 'POST',
    body: { opportunityId, message },
  })
  return data.item
}
