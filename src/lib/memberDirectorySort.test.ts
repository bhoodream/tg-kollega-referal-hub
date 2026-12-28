import { describe, expect, it } from 'vitest'
import type { MemberDirectoryEntry, SearchStatus } from './types'
import { sortMembersByPerspective } from './memberDirectorySort'

const makeEntry = (
  name: string,
  searchStatus: SearchStatus | null | undefined,
  publishedOpportunityCount = 0,
): MemberDirectoryEntry => ({
  member: {
    id: name,
    telegram_id: 1,
    display_name: name,
    role: 'both',
    is_active: true,
  },
  profile: searchStatus
    ? {
        id: `profile-${name}`,
        member: name,
        headline: name,
        is_anonymous: false,
        search_status: searchStatus,
      }
    : null,
  photoUrl: null,
  hasCvFile: false,
  feedbackCount: 0,
  publishedOpportunityCount,
  hasDonations: false,
})

describe('sortMembersByPerspective', () => {
  it('prioritizes hiring members for candidate perspective', () => {
    const entries = [
      makeEntry('Анна', 'active'),
      makeEntry('Борис', 'hiring'),
      makeEntry('Виктор', 'passive'),
      makeEntry('Галина', 'hired'),
      makeEntry('Дмитрий', null),
    ]

    const sorted = sortMembersByPerspective(entries, 'candidate')

    expect(sorted.map((entry) => entry.member.display_name)).toEqual([
      'Борис',
      'Анна',
      'Виктор',
      'Галина',
      'Дмитрий',
    ])
  })

  it('prioritizes hiring with refs, then hiring, then refs for candidate perspective', () => {
    const entries = [
      makeEntry('Анна', 'active', 2),
      makeEntry('Борис', 'hiring', 1),
      makeEntry('Виктор', 'hiring'),
      makeEntry('Галина', 'passive', 3),
      makeEntry('Дмитрий', 'active'),
    ]

    const sorted = sortMembersByPerspective(entries, 'candidate')

    expect(sorted.map((entry) => entry.member.display_name)).toEqual([
      'Борис',
      'Виктор',
      'Анна',
      'Галина',
      'Дмитрий',
    ])
  })

  it('prioritizes active then passive for referrer perspective', () => {
    const entries = [
      makeEntry('Анна', 'hiring'),
      makeEntry('Борис', 'passive'),
      makeEntry('Виктор', 'active'),
      makeEntry('Галина', 'hired'),
      makeEntry('Дмитрий', null),
    ]

    const sorted = sortMembersByPerspective(entries, 'referrer')

    expect(sorted.map((entry) => entry.member.display_name)).toEqual([
      'Виктор',
      'Борис',
      'Анна',
      'Галина',
      'Дмитрий',
    ])
  })

  it('sorts alphabetically within the same tier', () => {
    const entries = [
      makeEntry('Яна', 'active'),
      makeEntry('Анна', 'active'),
      makeEntry('Мария', 'active'),
    ]

    const sorted = sortMembersByPerspective(entries, 'referrer')

    expect(sorted.map((entry) => entry.member.display_name)).toEqual([
      'Анна',
      'Мария',
      'Яна',
    ])
  })
})
