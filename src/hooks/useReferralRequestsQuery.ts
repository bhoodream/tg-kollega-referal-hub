import { useQuery } from '@tanstack/react-query'
import { fetchReferralRequestsList } from '../lib/fetchReferralRequests'
import { MAX_LIST_FETCH } from '../lib/listPagination'
import { queryKeys } from '../lib/queryKeys'
import type { ReferralRequestDirection } from '../lib/fetchReferralRequests'
import { fetchReferralRequestById } from '../lib/fetchReferralRequests'

export const useReferralRequestsListQuery = (
  direction: ReferralRequestDirection,
  enabled = true,
) =>
  useQuery({
    queryKey: queryKeys.requests.list({ direction, page: 1, pageSize: MAX_LIST_FETCH }),
    queryFn: () => fetchReferralRequestsList(direction),
    enabled,
  })

export const useReferralRequestDetailQuery = (
  requestId: string,
  direction: ReferralRequestDirection,
) =>
  useQuery({
    queryKey: queryKeys.requests.detail(direction, requestId),
    queryFn: () => fetchReferralRequestById(direction, requestId),
    enabled: Boolean(requestId),
  })
