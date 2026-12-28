import type { PaginatedResult } from './listPagination'
import type { MemberDetailEntry, MemberDirectoryEntry } from './types'

export const serializeMemberDirectoryEntry = (
  entry: MemberDirectoryEntry,
): MemberDirectoryEntry => entry

export const serializeMemberDetailEntry = (entry: MemberDetailEntry): MemberDetailEntry => entry

export const serializePaginatedMemberDirectory = (
  result: PaginatedResult<MemberDirectoryEntry>,
): PaginatedResult<MemberDirectoryEntry> => ({
  ...result,
  items: result.items.map((item) => serializeMemberDirectoryEntry(item)),
})
