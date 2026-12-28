import { describe, expect, it } from 'vitest'
import {
  collectReviewedRequestIds,
  filterEligibleFeedbackRequests,
  pickEligibleRequestId,
  readAboutMeFeedbackMeta,
  readAuthoredFeedbackMeta,
  readEligibleRequestOptionLabel,
  readFeedbackCounterpartyName,
  readFeedbackRequestTitle,
} from './feedbackMeta'
import type { TrReferralFeedback, TrReferralRequest } from './types'

const referrerFeedback = {
  id: 'f1',
  author_side: 'referrer',
  author: { id: 'r1', display_name: 'Игорь', telegram_id: 1, role: 'referrer' },
  request: {
    id: 'req1',
    status: 'referred',
    candidate: { id: 'c1', display_name: 'Мария', telegram_id: 2, role: 'candidate' },
    profile: 'p1',
    opportunity: {
      id: 'o1',
      title: 'Backend Go',
      status: 'published',
      company: 'co1',
      referrer: { id: 'r1', display_name: 'Игорь', telegram_id: 1, role: 'referrer' },
    },
  },
  rating: 5,
  text: 'Отлично',
  would_recommend: true,
} as TrReferralFeedback

describe('feedbackMeta', () => {
  it('reads request title from expanded feedback request', () => {
    expect(readFeedbackRequestTitle(referrerFeedback.request)).toBe('Backend Go')
  })

  it('falls back when feedback request is not expanded', () => {
    expect(readFeedbackRequestTitle('req1')).toBe('Заявка')
  })

  it('reads counterparty for referrer-authored feedback', () => {
    expect(readFeedbackCounterpartyName(referrerFeedback)).toBe('Мария')
  })

  it('shows recipient for authored feedback', () => {
    expect(readAuthoredFeedbackMeta(referrerFeedback)).toBe('Кому: Мария')
  })

  it('shows author for feedback about viewer', () => {
    expect(readAboutMeFeedbackMeta(referrerFeedback)).toBe('От: Игорь')
  })

  it('includes owner name in eligible request option label', () => {
    const request = referrerFeedback.request as TrReferralRequest

    expect(readEligibleRequestOptionLabel(request, 'r1')).toBe(
      'Backend Go · вы реферер · Мария (Реферал дан)',
    )
    expect(readEligibleRequestOptionLabel(request, 'c1')).toBe(
      'Backend Go · вы соискатель · Игорь (Реферал дан)',
    )
  })

  it('lists only referred or completed requests without feedback', () => {
    const requests = {
      incoming: [
        { id: 'req1', status: 'referred' },
        { id: 'req2', status: 'completed' },
        { id: 'req3', status: 'new' },
      ] as TrReferralRequest[],
      outgoing: [{ id: 'req4', status: 'referred' }] as TrReferralRequest[],
    }

    expect(filterEligibleFeedbackRequests(requests, ['req1'])).toEqual([
      { id: 'req2', status: 'completed' },
      { id: 'req4', status: 'referred' },
    ])
  })

  it('collects reviewed request ids from feedback items', () => {
    expect(collectReviewedRequestIds([referrerFeedback])).toEqual(['req1'])
  })

  it('excludes reviewed requests when ids use different Directus value types', () => {
    const requests = {
      incoming: [{ id: 12, status: 'referred' }] as unknown as TrReferralRequest[],
      outgoing: [{ id: 13, status: 'completed' }] as unknown as TrReferralRequest[],
    }

    expect(filterEligibleFeedbackRequests(requests, ['12'])).toEqual([
      { id: 13, status: 'completed' },
    ])
  })

  it('keeps current eligible request id when still available', () => {
    const eligible = [{ id: 1 }, { id: 2 }] as unknown as TrReferralRequest[]

    expect(pickEligibleRequestId(eligible, '2')).toBe('2')
    expect(pickEligibleRequestId(eligible, 2)).toBe('2')
    expect(pickEligibleRequestId(eligible, 'missing')).toBe('1')
    expect(pickEligibleRequestId([], '1')).toBe('')
  })
})
