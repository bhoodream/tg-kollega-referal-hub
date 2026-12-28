import { useQuery } from '@tanstack/react-query'
import { fetchMembersList } from '../lib/fetchMembers'
import { MAX_LIST_FETCH } from '../lib/listPagination'
import { queryKeys } from '../lib/queryKeys'

export const useMembersListQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.members.list({ page: 1, pageSize: MAX_LIST_FETCH }),
    queryFn: fetchMembersList,
    enabled,
  })
