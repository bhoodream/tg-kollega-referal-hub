import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TrMember, TrOpportunity, TrProfile } from './types'

vi.mock('./opportunityService', () => ({
  getOpportunity: vi.fn(),
}))

vi.mock('./referralService', () => ({
  listLatestRequestStatusByOpportunityForCandidate: vi.fn(),
}))

import { getOpportunity } from './opportunityService'
import { listLatestRequestStatusByOpportunityForCandidate } from './referralService'
import { getOpportunityForViewer } from './opportunityDetailService'

const viewer: TrMember = {
  id: '10',
  public_id: 'viewer-pub',
  telegram_id: 100,
  display_name: 'Viewer',
  role: 'candidate',
}

const opportunity: TrOpportunity = {
  id: '101',
  public_id: 'opp-pub-1',
  referrer: { id: '20', display_name: 'Referrer', telegram_id: 200, role: 'referrer' },
  company: { id: '1', name: 'Acme' },
  title: 'Go Developer',
  status: 'published',
}

describe('getOpportunityForViewer', () => {
  beforeEach(() => {
    vi.mocked(getOpportunity).mockReset()
    vi.mocked(listLatestRequestStatusByOpportunityForCandidate).mockReset()
  })

  it('returns published opportunities for non-owners', async () => {
    vi.mocked(getOpportunity).mockResolvedValueOnce(opportunity)
    vi.mocked(listLatestRequestStatusByOpportunityForCandidate).mockResolvedValueOnce({
      'opp-pub-1': 'new',
    })

    const result = await getOpportunityForViewer(viewer, null, 'opp-pub-1')

    expect(result?.id).toBe('101')
    expect(result?.myRequestStatus).toBe('new')
    expect(result?.isOwner).toBe(false)
  })

  it('hides non-published opportunities from non-owners', async () => {
    vi.mocked(getOpportunity).mockResolvedValueOnce({ ...opportunity, status: 'draft' })

    const result = await getOpportunityForViewer(viewer, null, 'opp-pub-1')

    expect(result).toBeNull()
  })

  it('allows owners to read draft opportunities', async () => {
    vi.mocked(getOpportunity).mockResolvedValueOnce({
      ...opportunity,
      status: 'draft',
      referrer: viewer,
    })

    const result = await getOpportunityForViewer(viewer, null, 'opp-pub-1')

    expect(result?.status).toBe('draft')
    expect(result?.myRequestStatus).toBeNull()
    expect(result?.isOwner).toBe(true)
  })

  it('scores match data for viewers with profile', async () => {
    const profile: TrProfile = {
      id: '30',
      member: viewer,
      headline: 'Backend',
      is_anonymous: false,
      role: { id: 'role-1', name: 'Backend' },
    }

    vi.mocked(getOpportunity).mockResolvedValueOnce({
      ...opportunity,
      role: { id: 'role-1', name: 'Backend' },
    })
    vi.mocked(listLatestRequestStatusByOpportunityForCandidate).mockResolvedValueOnce({})

    const result = await getOpportunityForViewer(viewer, profile, 'opp-pub-1')

    expect(result?.matchScore).toBeGreaterThan(0)
    expect(result?.matchedFields.role).toBe(true)
  })
})
