import { describe, expect, it } from 'vitest'
import type { TrReferralRequest } from './types'
import { readRequestDetailActions } from './requestDetailActions'

const request: TrReferralRequest = {
  id: '5',
  public_id: 'req-uuid',
  status: 'new',
  opportunity: {
    id: '10',
    public_id: 'opp-uuid',
    title: 'Backend',
    status: 'published',
    company: '7',
    referrer: {
      id: 'ref-pub',
      public_id: 'ref-pub',
      telegram_id: 200,
      display_name: 'Referrer',
      role: 'referrer',
    },
  },
  candidate: {
    id: 'cand-pub',
    public_id: 'cand-pub',
    telegram_id: 300,
    display_name: 'Candidate',
    role: 'candidate',
  },
  profile: '8',
}

describe('readRequestDetailActions', () => {
  it('returns referrer actions for the opportunity owner', () => {
    const actions = readRequestDetailActions('ref-pub', request)

    expect(actions.actor).toBe('referrer')
    expect(actions.incomingActions.map((action) => action.status)).toEqual(['seen', 'rejected'])
    expect(actions.outgoing).toEqual({ canComplete: false, canWithdraw: false })
  })

  it('returns candidate actions for the request author', () => {
    const actions = readRequestDetailActions('cand-pub', request)

    expect(actions.actor).toBe('candidate')
    expect(actions.incomingActions).toEqual([])
    expect(actions.outgoing).toEqual({ canComplete: false, canWithdraw: true })
  })

  it('returns no actions for unrelated members', () => {
    const actions = readRequestDetailActions('other-pub', request)

    expect(actions.actor).toBeNull()
    expect(actions.incomingActions).toEqual([])
    expect(actions.outgoing).toEqual({ canComplete: false, canWithdraw: false })
  })
})
