import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TrMember, TrOpportunity } from './types'
import {
  buildMemberDetailOpportunityCards,
  readMemberDetailMatchProfile,
  toMemberDetailOpportunityCard,
} from './memberDetailOpportunities'
import { EMPTY_MATCHED_FIELDS } from './opportunityMatch'

vi.mock('./referralService', () => ({
  listLatestRequestStatusByOpportunityForCandidate: vi.fn(),
}))

import { listLatestRequestStatusByOpportunityForCandidate } from './referralService'

const viewer: TrMember = {
  id: '10',
  public_id: 'viewer-pub',
  telegram_id: 900_000_010,
  display_name: 'Viewer',
  role: 'candidate',
}

const profileMemberId = '2'

const matchedOpportunity: TrOpportunity & {
  matchScore: number
  matchedFields: typeof EMPTY_MATCHED_FIELDS
  matchedSkillIds: string[]
} = {
  id: '101',
  public_id: 'opp-pub-1',
  referrer: '2',
  company: { id: '1', name: 'Acme' },
  title: 'Go Developer',
  status: 'published',
  matchScore: 3,
  matchedFields: { ...EMPTY_MATCHED_FIELDS, role: true },
  matchedSkillIds: ['skill-1'],
}

describe('memberDetailOpportunities', () => {
  beforeEach(() => {
    vi.mocked(listLatestRequestStatusByOpportunityForCandidate).mockReset()
  })

  it('returns undefined match profile for own member page', () => {
    expect(
      readMemberDetailMatchProfile(viewer, null, viewer.id),
    ).toBeUndefined()
  })

  it('maps match score and request status onto opportunity cards', () => {
    const card = toMemberDetailOpportunityCard(matchedOpportunity, 'new')

    expect(card.id).toBe('opp-pub-1')
    expect(card.matchScore).toBe(3)
    expect(card.matchedFields?.role).toBe(true)
    expect(card.myRequestStatus).toBe('new')
  })

  it('loads request statuses for another member profile', async () => {
    vi.mocked(listLatestRequestStatusByOpportunityForCandidate).mockResolvedValueOnce({
      'opp-pub-1': 'seen',
    })

    const cards = await buildMemberDetailOpportunityCards(
      viewer,
      null,
      [matchedOpportunity],
      profileMemberId,
    )

    expect(listLatestRequestStatusByOpportunityForCandidate).toHaveBeenCalledWith('10')
    expect(cards[0]?.myRequestStatus).toBe('seen')
  })

  it('skips request statuses on own profile using public member id', async () => {
    const cards = await buildMemberDetailOpportunityCards(
      viewer,
      null,
      [matchedOpportunity],
      viewer.public_id!,
    )

    expect(listLatestRequestStatusByOpportunityForCandidate).not.toHaveBeenCalled()
    expect(cards[0]?.myRequestStatus).toBeNull()
  })
})
