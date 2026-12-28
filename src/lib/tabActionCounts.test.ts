import { describe, expect, it } from 'vitest'
import type { TrReferralFeedback, TrReferralRequest } from './types'
import {
  countComposeEligibleFeedback,
  countHomeHighlightedItems,
  countIncomingActionNeeded,
  countOutgoingActionNeeded,
  resolveTabActionBadges,
  sortRequestsByActionNeeded,
} from './tabActionCounts'

const request = (status: TrReferralRequest['status'], id: string): TrReferralRequest =>
  ({
    id,
    status,
    opportunity: { title: 'Role' },
    candidate: 'c-1',
  }) as TrReferralRequest

const feedback = (requestId: string): TrReferralFeedback =>
  ({
    id: `fb-${requestId}`,
    request: requestId,
    rating: 5,
    text: 'ok',
  }) as TrReferralFeedback

describe('tabActionCounts', () => {
  it('counts incoming requests that need referrer action', () => {
    const items = [
      request('new', '1'),
      request('seen', '2'),
      request('referred', '3'),
      request('rejected', '4'),
    ]
    expect(countIncomingActionNeeded(items)).toBe(2)
  })

  it('counts outgoing requests waiting for candidate confirmation', () => {
    const items = [
      request('referred', '1'),
      request('seen', '2'),
      request('completed', '3'),
    ]
    expect(countOutgoingActionNeeded(items)).toBe(1)
  })

  it('counts eligible feedback minus already authored reviews', () => {
    const eligible = [request('referred', '1'), request('completed', '2')]
    const authored = [feedback('1')]
    expect(countComposeEligibleFeedback(eligible, authored)).toBe(1)
  })

  it('maps referrer perspective to incoming requests and home compose badges', () => {
    const badges = resolveTabActionBadges({
      perspective: 'referrer',
      incomingItems: [request('new', '1')],
      outgoingItems: [],
      eligibleRequests: [request('referred', '2')],
      authoredFeedback: [],
    })
    expect(badges).toEqual({ home: 2, requests: 1 })
  })

  it('maps candidate perspective to outgoing referred and home compose badges', () => {
    const badges = resolveTabActionBadges({
      perspective: 'candidate',
      memberRole: 'both',
      incomingItems: [request('new', '1')],
      outgoingItems: [request('referred', '2')],
      eligibleRequests: [request('completed', '3')],
      authoredFeedback: [],
    })
    expect(badges).toEqual({ home: 2, requests: 1 })
  })

  it('omits zero badges', () => {
    const badges = resolveTabActionBadges({
      perspective: 'candidate',
      memberRole: 'candidate',
      incomingItems: [],
      outgoingItems: [request('seen', '1')],
      eligibleRequests: [request('referred', '2')],
      authoredFeedback: [feedback('2')],
    })
    expect(badges).toEqual({})
  })

  it('uses only incoming list for referrer perspective', () => {
    const badges = resolveTabActionBadges({
      perspective: 'referrer',
      incomingItems: [request('new', '1')],
      outgoingItems: [request('referred', '2'), request('referred', '3')],
      eligibleRequests: [],
      authoredFeedback: [],
    })
    expect(badges).toEqual({ home: 1, requests: 1 })
  })

  it('uses only outgoing list for candidate perspective', () => {
    const badges = resolveTabActionBadges({
      perspective: 'candidate',
      memberRole: 'candidate',
      incomingItems: [request('new', '1'), request('seen', '2')],
      outgoingItems: [request('referred', '3')],
      eligibleRequests: [],
      authoredFeedback: [],
    })
    expect(badges).toEqual({ home: 1, requests: 1 })
  })

  it('counts every highlighted home item across urgent, profile, and feedback sections', () => {
    expect(
      countHomeHighlightedItems({
        perspective: 'candidate',
        memberRole: 'candidate',
        profile: null,
        incomingItems: [request('new', '1')],
        outgoingItems: [request('referred', '2'), request('referred', '3')],
        eligibleRequests: [request('completed', '4'), request('completed', '5')],
        authoredFeedback: [],
      }),
    ).toBe(5)
  })

  it('sorts actionable requests to the top for the active perspective', () => {
    const items = [
      request('completed', '1'),
      request('new', '2'),
      request('referred', '3'),
      request('seen', '4'),
    ]

    expect(sortRequestsByActionNeeded(items, 'referrer').map((item) => item.id)).toEqual([
      '2',
      '4',
      '1',
      '3',
    ])
    expect(sortRequestsByActionNeeded(items, 'candidate').map((item) => item.id)).toEqual([
      '3',
      '1',
      '2',
      '4',
    ])
  })
})
