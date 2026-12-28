import { describe, expect, it } from 'vitest'
import type { MemberDetailEntry, MemberDirectoryEntry } from './types'
import {
  readMemberDetailIdentitySignals,
  readMemberListIdentitySignals,
} from './memberIdentitySignals'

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
    cv_url: 'https://example.com/cv',
  },
  photoUrl: 'https://t.me/i/userpic/320/a.svg',
  hasCvFile: true,
  feedbackCount: 2,
  publishedOpportunityCount: 3,
  hasDonations: false,
}

const detailEntry: MemberDetailEntry = {
  ...baseEntry,
  opportunities: [{ id: 'opp-1', title: 'Go', status: 'published' } as MemberDetailEntry['opportunities'][number]],
  feedback: [{ id: 'fb-1', rating: 5, text: 'ok' } as MemberDetailEntry['feedback'][number]],
}

describe('memberIdentitySignals', () => {
  it('reads list identity signals from directory counts', () => {
    expect(readMemberListIdentitySignals(baseEntry)).toEqual({
      searchStatus: 'active',
      hasCvFile: true,
      hasFeedback: true,
      hasOpportunities: true,
      hasContribution: false,
      hasStarsDonation: false,
      inactiveLabel: null,
    })
  })

  it('reads detail identity signals from loaded collections', () => {
    expect(readMemberDetailIdentitySignals(detailEntry)).toEqual({
      searchStatus: 'active',
      hasCvFile: true,
      hasFeedback: true,
      hasOpportunities: true,
      hasContribution: false,
      hasStarsDonation: false,
      contributionLabel: null,
      starsDonationLabel: null,
      inactiveLabel: null,
    })
  })

  it('builds separate contribution and stars labels', () => {
    expect(
      readMemberDetailIdentitySignals({
        ...detailEntry,
        donationMonthRubTotal: 100,
        donationMonthStarsTotal: 50,
      }),
    ).toEqual({
      searchStatus: 'active',
      hasCvFile: true,
      hasFeedback: true,
      hasOpportunities: true,
      hasContribution: true,
      hasStarsDonation: true,
      contributionLabel: 'Внёс взнос: 100 ₽',
      starsDonationLabel: 'Донат: 50 ★',
      inactiveLabel: null,
    })
  })

  it('exposes inactive label for deactivated members', () => {
    const entry: MemberDirectoryEntry = {
      ...baseEntry,
      member: { ...baseEntry.member, is_active: false },
    }

    expect(readMemberListIdentitySignals(entry).inactiveLabel).toBe('Неактивен')
  })
})
