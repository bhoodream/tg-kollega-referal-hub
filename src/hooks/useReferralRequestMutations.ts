import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createReferralRequest,
  updateReferralRequestStatus,
} from '../lib/fetchReferralRequests'
import { queryKeys } from '../lib/queryKeys'
import type { ReferralRequestStatus } from '../lib/types'

export const useReferralRequestMutations = () => {
  const queryClient = useQueryClient()

  const invalidateRequests = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.requests.all })
    await queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.all })
  }

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReferralRequestStatus }) =>
      updateReferralRequestStatus(id, status),
    onSuccess: async () => {
      await invalidateRequests()
    },
  })

  const createMutation = useMutation({
    mutationFn: ({ opportunityId, message }: { opportunityId: string; message: string }) =>
      createReferralRequest(opportunityId, message),
    onSuccess: async () => {
      await invalidateRequests()
    },
  })

  return {
    updateStatusMutation,
    createMutation,
  }
}
