import { useQuery } from '@tanstack/react-query'
import { fetchOpportunitiesList } from '../lib/fetchOpportunities'
import { MAX_LIST_FETCH } from '../lib/listPagination'
import { queryKeys, type OpportunityListParams } from '../lib/queryKeys'
import type { OpportunityListMode } from '../lib/fetchOpportunities'

export const useOpportunitiesListQuery = (mode: OpportunityListMode, enabled = true) => {
  const params: OpportunityListParams = {
    mine: mode === 'mine',
    match: mode === 'match',
    page: 1,
    pageSize: MAX_LIST_FETCH,
  }

  return useQuery({
    queryKey: queryKeys.opportunities.list(params),
    queryFn: () => fetchOpportunitiesList(mode),
    enabled,
  })
}
