import { useQuery } from '@tanstack/react-query'
import { fetchMemberById } from '../lib/fetchMembers'
import { queryKeys } from '../lib/queryKeys'

export const useMemberDetailQuery = (memberId: string) =>
  useQuery({
    queryKey: queryKeys.members.detail(memberId),
    queryFn: () => fetchMemberById(memberId),
    enabled: Boolean(memberId),
  })
