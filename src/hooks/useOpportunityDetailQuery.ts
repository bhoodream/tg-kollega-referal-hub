import { useQuery } from '@tanstack/react-query'
import { fetchOpportunityById } from '../lib/fetchOpportunities'
import { queryKeys } from '../lib/queryKeys'
import type { AppPerspective } from './useAppPerspective'

export const useOpportunityDetailQuery = (
  opportunityId: string | undefined,
  perspective: AppPerspective,
) => {
  const queryPerspective = perspective === 'referrer' ? 'referrer' : 'candidate'

  return useQuery({
    queryKey: queryKeys.opportunities.detail(opportunityId ?? '', queryPerspective),
    queryFn: () => fetchOpportunityById(opportunityId!),
    enabled: Boolean(opportunityId),
  })
}
