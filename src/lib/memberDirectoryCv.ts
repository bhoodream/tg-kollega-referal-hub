import type { MemberDirectoryEntry } from './types'

export const readMemberHasCvFile = (
  entry: Pick<MemberDirectoryEntry, 'hasCvFile' | 'profile'>,
): boolean => {
  if (entry.hasCvFile) {
    return true
  }

  return Boolean(entry.profile?.cv_url?.trim())
}
