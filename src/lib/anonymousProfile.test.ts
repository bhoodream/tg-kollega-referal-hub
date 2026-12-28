import { describe, expect, it } from 'vitest'
import { redactAnonymousProfile } from './anonymousProfile'
import type { TrMember, TrProfile } from './types'

describe('anonymousProfile', () => {
  it('redacts sensitive fields for anonymous profiles', () => {
    const member: TrMember = {
      id: '1',
      telegram_id: 1,
      display_name: 'A',
      role: 'candidate',
      telegram_username: 'secret',
    }
    const profile: TrProfile = {
      id: '10',
      member,
      headline: 'Engineer',
      company: { id: '99', name: 'Acme' },
      cv_url: 'https://example.com/cv',
      profile_url: 'https://example.com/me',
      is_anonymous: true,
    }

    const redacted = redactAnonymousProfile(profile)
    expect(redacted.headline).toBe('Engineer')
    expect(redacted.cv_url).toBeNull()
    expect(redacted.profile_url).toBeNull()
    expect(redacted.company).toBeNull()
    if (typeof redacted.member === 'object' && redacted.member) {
      expect(redacted.member.telegram_username).toBeNull()
    }
  })
})
