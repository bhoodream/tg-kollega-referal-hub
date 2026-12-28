import { describe, expect, it } from 'vitest'
import { buildHomeHubSummary } from './homeHubSummary'

describe('buildHomeHubSummary', () => {
  it('returns calm headline when nothing needs attention', () => {
    expect(
      buildHomeHubSummary({
        urgentRequests: 0,
        pendingFeedback: 0,
        needsProfile: false,
      }),
    ).toEqual({
      total: 0,
      headline: '0',
      detail: 'Всё спокойно',
    })
  })

  it('sums urgent requests, feedback and profile into total', () => {
    const summary = buildHomeHubSummary({
      urgentRequests: 2,
      pendingFeedback: 1,
      needsProfile: true,
    })

    expect(summary.total).toBe(4)
    expect(summary.headline).toBe('4')
  })

  it('builds detail parts for requests and feedback', () => {
    expect(
      buildHomeHubSummary({
        urgentRequests: 2,
        pendingFeedback: 1,
        needsProfile: false,
      }).detail,
    ).toBe('2 заявки · 1 отзыв')
  })

  it('includes profile part when profile is needed', () => {
    expect(
      buildHomeHubSummary({
        urgentRequests: 0,
        pendingFeedback: 0,
        needsProfile: true,
      }).detail,
    ).toBe('Нужен профиль')
  })

  it('uses singular and plural Russian forms', () => {
    expect(
      buildHomeHubSummary({
        urgentRequests: 1,
        pendingFeedback: 5,
        needsProfile: false,
      }).detail,
    ).toBe('1 заявка · 5 отзывов')
  })
})
