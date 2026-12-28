import type { AppPerspective } from '../hooks/useAppPerspective'
import type { MemberDirectoryEntry, SearchStatus } from './types'

const readDisplayName = (entry: MemberDirectoryEntry): string =>
  entry.member.display_name?.trim() || ''

const readMemberHasPublishedOpportunities = (entry: MemberDirectoryEntry): boolean =>
  entry.publishedOpportunityCount > 0

export const readMemberCandidateSortTier = (entry: MemberDirectoryEntry): number => {
  const searchStatus: SearchStatus | null | undefined = entry.profile?.search_status
  const isHiring = searchStatus === 'hiring'
  const hasRefs = readMemberHasPublishedOpportunities(entry)

  if (isHiring && hasRefs) {
    return 0
  }

  if (isHiring) {
    return 1
  }

  if (hasRefs) {
    return 2
  }

  return 3
}

export const readMemberSearchSortTier = (
  entry: MemberDirectoryEntry,
  perspective: AppPerspective,
): number => {
  const searchStatus: SearchStatus | null | undefined = entry.profile?.search_status

  if (perspective === 'candidate') {
    return readMemberCandidateSortTier(entry)
  }

  if (searchStatus === 'active') {
    return 0
  }

  if (searchStatus === 'passive') {
    return 1
  }

  return 2
}

export const sortMembersByPerspective = (
  entries: MemberDirectoryEntry[],
  perspective: AppPerspective,
): MemberDirectoryEntry[] =>
  [...entries].sort((left, right) => {
    const tierDiff =
      readMemberSearchSortTier(left, perspective) - readMemberSearchSortTier(right, perspective)

    if (tierDiff !== 0) {
      return tierDiff
    }

    return readDisplayName(left).localeCompare(readDisplayName(right), 'ru')
  })
