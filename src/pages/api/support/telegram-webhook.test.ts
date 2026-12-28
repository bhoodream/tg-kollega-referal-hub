import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/apiAuth', () => ({
  jsonResponse: (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
}))

vi.mock('../../../lib/telegramWebhookSecret', () => ({
  assertTelegramWebhookSecret: vi.fn(),
}))

vi.mock('../../../lib/supportConfig', () => ({
  resolveSupportPaymentsMode: vi.fn(() => 'live'),
  getSupportConfig: vi.fn(() => ({
    starsPresets: [50, 100, 250],
  })),
}))

vi.mock('../../../lib/starsInvoice', async () => {
  const actual = await vi.importActual<typeof import('../../../lib/starsInvoice')>(
    '../../../lib/starsInvoice',
  )
  return actual
})

vi.mock('../../../lib/telegramBotApi', () => ({
  answerPreCheckoutQuery: vi.fn(),
}))

vi.mock('../../../lib/supportDonationStore', () => ({
  buildStarsDonationInput: vi.fn(),
  recordSupportDonation: vi.fn(),
}))

vi.mock('../../../lib/telegramBotUpdates', () => ({
  handleTelegramBotUpdate: vi.fn(),
}))

import { assertTelegramWebhookSecret } from '../../../lib/telegramWebhookSecret'
import { answerPreCheckoutQuery } from '../../../lib/telegramBotApi'
import { POST } from './telegram-webhook'

const asContext = (request: Request): APIContext =>
  ({ request }) as unknown as APIContext

describe('POST /api/support/telegram-webhook', () => {
  beforeEach(() => {
    vi.mocked(assertTelegramWebhookSecret).mockReset()
    vi.mocked(answerPreCheckoutQuery).mockReset()
  })

  it('returns 401 when telegram secret is invalid', async () => {
    vi.mocked(assertTelegramWebhookSecret).mockImplementation(() => {
      throw new Error('bad secret')
    })
    const response = await POST(
      asContext(
        new Request('https://example.com/api/support/telegram-webhook', {
          method: 'POST',
          body: JSON.stringify({}),
        }),
      ),
    )
    expect(response.status).toBe(401)
  })

  it('rejects invalid stars pre-checkout amounts', async () => {
    const response = await POST(
      asContext(
        new Request('https://example.com/api/support/telegram-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pre_checkout_query: {
              id: 'q1',
              currency: 'XTR',
              total_amount: 77,
              invoice_payload: 'support:m1:77',
            },
          }),
        }),
      ),
    )
    expect(response.status).toBe(200)
    expect(answerPreCheckoutQuery).toHaveBeenCalledWith('q1', false)
  })

  it('accepts valid stars pre-checkout amounts', async () => {
    const response = await POST(
      asContext(
        new Request('https://example.com/api/support/telegram-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pre_checkout_query: {
              id: 'q2',
              currency: 'XTR',
              total_amount: 50,
              invoice_payload: 'support:m1:50',
            },
          }),
        }),
      ),
    )
    expect(response.status).toBe(200)
    expect(answerPreCheckoutQuery).toHaveBeenCalledWith('q2', true)
  })
})
