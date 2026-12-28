import { describe, expect, it } from 'vitest'
import type { MemberDirectoryEntry } from './types'
import { readMemberHasCvFile } from './memberDirectoryCv'

const entryWithCv: MemberDirectoryEntry = {
  member: {
    id: 'member-1',
    telegram_id: 1,
    display_name: 'Алиса',
    role: 'both',
    is_active: true,
  },
  profile: {
    id: 'profile-1',
    member: 'member-1',
    headline: 'Backend',
    cv_url: 'https://example.com/cv',
    is_anonymous: false,
  },
  photoUrl: null,
  hasCvFile: true,
  feedbackCount: 0,
  publishedOpportunityCount: 0,
  hasDonations: false,
}

describe('memberDirectoryCv', () => {
  it('detects an external cv_url from the entry flag and profile', () => {
    expect(readMemberHasCvFile(entryWithCv)).toBe(true)
    expect(readMemberHasCvFile({ ...entryWithCv, hasCvFile: false, profile: null })).toBe(false)
    expect(
      readMemberHasCvFile({
        ...entryWithCv,
        hasCvFile: false,
        profile: { ...entryWithCv.profile!, cv_url: 'https://example.com/cv' },
      }),
    ).toBe(true)
  })

  it('hides cv for anonymous profiles', () => {
    const entry: MemberDirectoryEntry = {
      ...entryWithCv,
      profile: {
        ...entryWithCv.profile!,
        is_anonymous: true,
        cv_url: null,
      },
      hasCvFile: false,
    }

    expect(readMemberHasCvFile(entry)).toBe(false)
  })
})
