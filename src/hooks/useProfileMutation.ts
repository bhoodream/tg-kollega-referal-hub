import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  saveProfileRequest,
  type ProfileMutationBody,
} from '../lib/fetchProfileAndFeedback'
import { queryKeys } from '../lib/queryKeys'

export const useProfileMutations = () => {
  const queryClient = useQueryClient()

  const invalidateProfile = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.profile })
  }

  const saveMutation = useMutation({
    mutationFn: (body: ProfileMutationBody) => saveProfileRequest(body),
    onSuccess: async (profile) => {
      queryClient.setQueryData(queryKeys.profile, profile)
      await invalidateProfile()
    },
  })

  return {
    saveMutation,
  }
}
