import type { TrMember, TrProfile } from './types'

export const resolveMemberDirectoryPhotoUrl = (
  member: TrMember,
  profile: TrProfile | null,
): string | null => {
  if (profile?.is_anonymous) {
    return null
  }

  const photoUrl = member.photo_url?.trim()
  return photoUrl || null
}
