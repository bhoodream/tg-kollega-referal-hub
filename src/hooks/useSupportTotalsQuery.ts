import { useQuery } from '@tanstack/react-query'
import { fetchSupportTotals } from '../lib/fetchHubStats'
import { queryKeys } from '../lib/queryKeys'

export const useSupportTotalsQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.supportTotals,
    queryFn: fetchSupportTotals,
    enabled,
  })
