import { describe, expect, it } from 'vitest'
import {
  buildStarsInvoicePayload,
  isValidSupportStarsPreCheckout,
  parseTelegramPreCheckoutQuery,
  parseTelegramSuccessfulPayment,
} from './starsInvoice'

describe('buildStarsInvoicePayload', () => {
  it('builds XTR invoice with empty provider token', () => {
    expect(
      buildStarsInvoicePayload({
        title: 'Донат: Коллега³',
        description: 'Добровольный донат проекту Коллега³',
        payload: 'support:m1:50',
        starsAmount: 50,
        priceLabel: 'Донат',
      }),
    ).toEqual({
      title: 'Донат: Коллега³',
      description: 'Добровольный донат проекту Коллега³',
      payload: 'support:m1:50',
      provider_token: '',
      currency: 'XTR',
      prices: [{ label: 'Донат', amount: 50 }],
    })
  })
})

describe('parseTelegramPreCheckoutQuery', () => {
  it('extracts pre_checkout_query id', () => {
    expect(
      parseTelegramPreCheckoutQuery({
        update_id: 1,
        pre_checkout_query: {
          id: 'query-1',
          from: { id: 42 },
          currency: 'XTR',
          total_amount: 50,
          invoice_payload: 'support:m1:50',
        },
      }),
    ).toEqual({
      id: 'query-1',
      currency: 'XTR',
      totalAmount: 50,
      invoicePayload: 'support:m1:50',
    })
  })

  it('returns null when pre_checkout_query is absent', () => {
    expect(parseTelegramPreCheckoutQuery({ update_id: 1 })).toBeNull()
  })
})

describe('parseTelegramSuccessfulPayment', () => {
  it('extracts successful stars payment', () => {
    expect(
      parseTelegramSuccessfulPayment({
        update_id: 2,
        message: {
          successful_payment: {
            currency: 'XTR',
            total_amount: 100,
            invoice_payload: 'support:m1:100',
            telegram_payment_charge_id: 'charge-1',
            provider_payment_charge_id: '',
          },
        },
      }),
    ).toEqual({
      currency: 'XTR',
      totalAmount: 100,
      invoicePayload: 'support:m1:100',
      telegramPaymentChargeId: 'charge-1',
    })
  })

  it('returns null when successful_payment is absent', () => {
    expect(parseTelegramSuccessfulPayment({ update_id: 2, message: {} })).toBeNull()
  })
})

describe('isValidSupportStarsPreCheckout', () => {
  it('accepts matching XTR payload and preset amount', () => {
    expect(
      isValidSupportStarsPreCheckout(
        {
          id: 'q1',
          currency: 'XTR',
          totalAmount: 50,
          invoicePayload: 'support:member-1:50',
        },
        [50, 100, 250],
      ),
    ).toBe(true)
  })

  it('rejects amount mismatch or unknown preset', () => {
    expect(
      isValidSupportStarsPreCheckout(
        {
          id: 'q1',
          currency: 'XTR',
          totalAmount: 50,
          invoicePayload: 'support:member-1:100',
        },
        [50, 100, 250],
      ),
    ).toBe(false)
    expect(
      isValidSupportStarsPreCheckout(
        {
          id: 'q1',
          currency: 'XTR',
          totalAmount: 77,
          invoicePayload: 'support:member-1:77',
        },
        [50, 100, 250],
      ),
    ).toBe(false)
  })
})
