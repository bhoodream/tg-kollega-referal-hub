import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createOpportunityRequest,
  deleteOpportunityRequest,
  updateOpportunityRequest,
  type OpportunityMutationBody,
} from '../lib/fetchOpportunities'
import { queryKeys } from '../lib/queryKeys'

export const useOpportunityMutations = () => {
  const queryClient = useQueryClient()

  const invalidateOpportunities = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.all })
  }

  const createMutation = useMutation({
    mutationFn: (body: OpportunityMutationBody) => createOpportunityRequest(body),
    onSuccess: async () => {
      await invalidateOpportunities()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: OpportunityMutationBody }) =>
      updateOpportunityRequest(id, body),
    onSuccess: async (item, { id }) => {
      queryClient.setQueryData(
        queryKeys.opportunities.detail(id, 'referrer'),
        item,
      )
      await invalidateOpportunities()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteOpportunityRequest(id),
    onSuccess: async () => {
      await invalidateOpportunities()
    },
  })

  return {
    createMutation,
    updateMutation,
    deleteMutation,
  }
}
