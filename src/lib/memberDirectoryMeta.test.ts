import { describe, expect, it } from 'vitest'
import type { MemberDirectoryEntry } from './types'
import {
  readMemberDirectorySubtitle,
  readMemberDirectoryTitle,
  readMemberDirectoryUsername,
  readMemberSearchSignalLabel,
} from './memberDirectoryMeta'

const baseEntry: MemberDirectoryEntry = {
  member: {
    id: 'member-1',
    telegram_id: 1,
    display_name: 'Алиса',
    telegram_username: 'alice',
    role: 'both',
    is_active: true,
  },
  profile: {
    id: 'profile-1',
    member: 'member-1',
    headline: 'Frontend',
    search_status: 'active',
    is_anonymous: false,
  },
  photoUrl: 'https://t.me/i/userpic/320/a.svg',
  hasCvFile: false,
  feedbackCount: 0,
  publishedOpportunityCount: 0,
  hasDonations: false,
}

describe('memberDirectoryMeta', () => {
  it('builds title and subtitle for a public profile', () => {
    expect(readMemberDirectoryTitle(baseEntry)).toBe('Алиса')
    expect(readMemberDirectorySubtitle(baseEntry)).toBe('Frontend')
    expect(readMemberDirectoryUsername(baseEntry)).toBe('@alice')
  })

  it('marks anonymous profiles in the title and hides username', () => {
    const entry: MemberDirectoryEntry = {
      ...baseEntry,
      profile: {
        ...baseEntry.profile!,
        is_anonymous: true,
      },
      photoUrl: null,
    }

    expect(readMemberDirectoryTitle(entry)).toBe('Frontend (анонимно)')
    expect(readMemberDirectoryUsername(entry)).toBeNull()
  })

  it('shows empty profile hint', () => {
    const entry: MemberDirectoryEntry = {
      ...baseEntry,
      profile: null,
    }

    expect(readMemberDirectorySubtitle(entry)).toBe('Профиль не заполнен')
  })

  it('uses company, role and grade when headline is missing', () => {
    const entry: MemberDirectoryEntry = {
      ...baseEntry,
      profile: {
        ...baseEntry.profile!,
        headline: '',
        company: { id: '3', name: 'Сбер' },
        role: { id: '1', name: 'Backend' },
        grade: { id: '2', name: 'Senior' },
      },
    }

    expect(readMemberDirectorySubtitle(entry)).toBe('Сбер · Backend · Senior')
  })

  it('exposes search signal only for active, passive, and hiring', () => {
    expect(readMemberSearchSignalLabel(baseEntry)).toBe('В поиске')

    expect(
      readMemberSearchSignalLabel({
        ...baseEntry,
        profile: { ...baseEntry.profile!, search_status: 'passive' },
      }),
    ).toBe('Открыт к предложениям')

    expect(
      readMemberSearchSignalLabel({
        ...baseEntry,
        profile: { ...baseEntry.profile!, search_status: 'hiring' },
      }),
    ).toBe('Нанимаю')

    expect(
      readMemberSearchSignalLabel({
        ...baseEntry,
        profile: { ...baseEntry.profile!, search_status: 'hired' },
      }),
    ).toBeNull()

    expect(
      readMemberSearchSignalLabel({
        ...baseEntry,
        profile: null,
      }),
    ).toBeNull()
  })
})
