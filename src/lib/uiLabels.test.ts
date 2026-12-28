import { describe, expect, it } from 'vitest'
import { formatMatchCount, OPPORTUNITY_MY_REQUEST_BADGE_LABELS, REFERRAL_REQUEST_STATUS_LABELS } from './uiLabels'

describe('uiLabels', () => {
  it('formats match count in russian', () => {
    expect(formatMatchCount(1)).toBe('1 совпадение')
    expect(formatMatchCount(3)).toBe('3 совпадения')
    expect(formatMatchCount(5)).toBe('5 совпадений')
  })

  it('translates request statuses', () => {
    expect(REFERRAL_REQUEST_STATUS_LABELS.completed).toBe('Завершена')
    expect(REFERRAL_REQUEST_STATUS_LABELS.referred).toBe('Реферал дан')
  })

  it('labels my request badge on opportunity cards', () => {
    expect(OPPORTUNITY_MY_REQUEST_BADGE_LABELS.new).toBe('Заявка отправлена')
    expect(OPPORTUNITY_MY_REQUEST_BADGE_LABELS.seen).toBe('Заявка просмотрена')
  })
})
