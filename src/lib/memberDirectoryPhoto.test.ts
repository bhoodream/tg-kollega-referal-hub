import { describe, expect, it } from 'vitest'
import { resolveMemberDirectoryPhotoUrl } from './memberDirectoryPhoto'
import type { TrMember, TrProfile } from './types'

const member: TrMember = {
  id: '1',
  public_id: 'member-pub-1',
  telegram_id: 100,
  display_name: 'Алиса',
  role: 'candidate',
  photo_url: 'https://t.me/i/userpic/320/a.svg',
}

const profile: TrProfile = {
  id: '10',
  member: '1',
  headline: 'Backend',
  is_anonymous: false,
}

describe('resolveMemberDirectoryPhotoUrl', () => {
  it('returns stored photo url for public profiles', () => {
    expect(resolveMemberDirectoryPhotoUrl(member, profile)).toBe(member.photo_url)
  })

  it('hides photo for anonymous profiles', () => {
    expect(
      resolveMemberDirectoryPhotoUrl(member, { ...profile, is_anonymous: true }),
    ).toBeNull()
  })

  it('returns null when member has no photo', () => {
    expect(resolveMemberDirectoryPhotoUrl({ ...member, photo_url: null }, profile)).toBeNull()
  })
})
