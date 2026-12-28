import { useQuery } from '@tanstack/react-query'
import { fetchProfile } from '../lib/fetchProfileAndFeedback'
import { queryKeys } from '../lib/queryKeys'

export const useProfileQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.profile,
    queryFn: fetchProfile,
    enabled,
  })
