import { describe, expect, it } from 'vitest'
import { readIncomingRequestMeta, readOutgoingRequestMeta } from './requestCardMeta'
import { statusBadgeClass } from './statusStyles'
import type { TrReferralRequest } from './types'

describe('requestCardMeta', () => {
  it('shows candidate label for incoming requests', () => {
    const request = {
      candidate: { id: '1', display_name: 'Мария', telegram_id: 1, role: 'candidate' },
      profile: { id: '2', headline: 'Middle Frontend', member: '1', is_anonymous: false },
      opportunity: { id: '3', title: 'Senior Frontend', status: 'published' },
    } as TrReferralRequest

    expect(readIncomingRequestMeta(request)).toBe('От: Мария · Middle Frontend')
  })

  it('marks anonymous incoming requests', () => {
    const request = {
      candidate: { id: '1', display_name: 'Пётр', telegram_id: 1, role: 'candidate' },
      profile: { id: '2', headline: 'Senior Backend', member: '1', is_anonymous: true },
      opportunity: { id: '3', title: 'Lead', status: 'published' },
    } as TrReferralRequest

    expect(readIncomingRequestMeta(request)).toContain('анонимно')
  })

  it('shows company and referrer for outgoing requests', () => {
    const request = {
      opportunity: {
        id: '3',
        title: 'Backend Go',
        status: 'published',
        company: { id: '4', name: 'Альфа Банк' },
        referrer: { id: '5', display_name: 'Игорь Реферер', telegram_id: 2, role: 'referrer' },
      },
    } as TrReferralRequest

    expect(readOutgoingRequestMeta(request)).toBe('Альфа Банк · реферер: Игорь Реферер')
  })
})

describe('statusBadgeClass', () => {
  it('returns colored badge classes', () => {
    expect(statusBadgeClass('success')).toContain('text-success')
    expect(statusBadgeClass('danger')).toContain('text-danger')
  })
})
