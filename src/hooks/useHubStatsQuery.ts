import { useQuery } from '@tanstack/react-query'
import { fetchHubStats } from '../lib/fetchHubStats'
import { queryKeys } from '../lib/queryKeys'

export const useHubStatsQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.hubStats,
    queryFn: fetchHubStats,
    enabled,
  })
