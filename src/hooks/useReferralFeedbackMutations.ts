import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createFeedbackRequest,
  updateFeedbackRequest,
  type FeedbackMutationBody,
  type FeedbackUpdateBody,
} from '../lib/fetchProfileAndFeedback'
import { queryKeys } from '../lib/queryKeys'

export const useReferralFeedbackMutations = () => {
  const queryClient = useQueryClient()

  const invalidateFeedback = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.feedback.all })
  }

  const createMutation = useMutation({
    mutationFn: (body: FeedbackMutationBody) => createFeedbackRequest(body),
    onSuccess: async () => {
      await invalidateFeedback()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: FeedbackUpdateBody }) =>
      updateFeedbackRequest(id, body),
    onSuccess: async () => {
      await invalidateFeedback()
    },
  })

  return {
    createMutation,
    updateMutation,
  }
}
