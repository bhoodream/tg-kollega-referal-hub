import { describe, expect, it } from 'vitest'
import { hasMatchingProfileData } from './matchingProfile'
import type { TrProfile } from './types'

describe('hasMatchingProfileData', () => {
  it('returns false when profile is missing', () => {
    expect(hasMatchingProfileData(null)).toBe(false)
  })

  it('returns false when headline is empty', () => {
    const profile = {
      id: '1',
      member: '2',
      headline: '  ',
      role: { id: '3', name: 'Frontend' },
    } as TrProfile

    expect(hasMatchingProfileData(profile)).toBe(false)
  })

  it('returns true when headline and role are set', () => {
    const profile = {
      id: '1',
      member: '2',
      headline: 'Backend dev',
      role: { id: '3', name: 'Backend' },
    } as TrProfile

    expect(hasMatchingProfileData(profile)).toBe(true)
  })
})
