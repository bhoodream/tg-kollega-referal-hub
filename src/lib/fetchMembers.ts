import { apiFetch } from './apiClient'
import { MAX_LIST_FETCH, type PaginatedResult } from './listPagination'
import type { MemberDetailEntry, MemberDirectoryEntry } from './types'

export const fetchMembersList = async (): Promise<PaginatedResult<MemberDirectoryEntry>> =>
  apiFetch<PaginatedResult<MemberDirectoryEntry>>(
    `/api/members?page=1&pageSize=${MAX_LIST_FETCH}`,
  )

export const fetchMemberById = async (id: string): Promise<MemberDetailEntry | null> => {
  const data = await apiFetch<{ item: MemberDetailEntry }>(
    `/api/members?id=${encodeURIComponent(id)}`,
  )
  return data.item ?? null
}
