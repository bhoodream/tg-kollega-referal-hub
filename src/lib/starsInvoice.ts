export type StarsInvoicePayload = {
  title: string
  description: string
  payload: string
  provider_token: ''
  currency: 'XTR'
  prices: Array<{ label: string; amount: number }>
}

export type TelegramPreCheckoutQuery = {
  id: string
  currency: string
  totalAmount: number
  invoicePayload: string
}

export type TelegramSuccessfulPayment = {
  currency: string
  totalAmount: number
  invoicePayload: string
  telegramPaymentChargeId: string
}

export const buildStarsInvoicePayload = (input: {
  title: string
  description: string
  payload: string
  starsAmount: number
  priceLabel: string
}): StarsInvoicePayload => ({
  title: input.title,
  description: input.description,
  payload: input.payload,
  provider_token: '',
  currency: 'XTR',
  prices: [{ label: input.priceLabel, amount: input.starsAmount }],
})

export const buildSupportStarsInvoicePayload = (input: {
  title: string
  memberId: string
  starsAmount: number
  description: string
  priceLabel: string
}): StarsInvoicePayload =>
  buildStarsInvoicePayload({
    title: input.title.slice(0, 32),
    description: input.description.slice(0, 255),
    payload: `support:${input.memberId}:${input.starsAmount}`.slice(0, 128),
    starsAmount: input.starsAmount,
    priceLabel: input.priceLabel,
  })

export const parseTelegramPreCheckoutQuery = (
  update: unknown,
): TelegramPreCheckoutQuery | null => {
  if (!update || typeof update !== 'object') {
    return null
  }

  const query = (update as { pre_checkout_query?: Record<string, unknown> }).pre_checkout_query
  if (!query || typeof query.id !== 'string') {
    return null
  }

  return {
    id: query.id,
    currency: typeof query.currency === 'string' ? query.currency : '',
    totalAmount: typeof query.total_amount === 'number' ? query.total_amount : 0,
    invoicePayload: typeof query.invoice_payload === 'string' ? query.invoice_payload : '',
  }
}

export const parseTelegramSuccessfulPayment = (
  update: unknown,
): TelegramSuccessfulPayment | null => {
  if (!update || typeof update !== 'object') {
    return null
  }

  const message = (update as { message?: { successful_payment?: Record<string, unknown> } })
    .message
  const payment = message?.successful_payment
  if (!payment) {
    return null
  }

  return {
    currency: typeof payment.currency === 'string' ? payment.currency : '',
    totalAmount: typeof payment.total_amount === 'number' ? payment.total_amount : 0,
    invoicePayload: typeof payment.invoice_payload === 'string' ? payment.invoice_payload : '',
    telegramPaymentChargeId:
      typeof payment.telegram_payment_charge_id === 'string'
        ? payment.telegram_payment_charge_id
        : '',
  }
}

const SUPPORT_STARS_PAYLOAD = /^support:([^:]+):(\d+)$/

export const isValidSupportStarsPreCheckout = (
  query: TelegramPreCheckoutQuery,
  allowedAmounts: readonly number[],
): boolean => {
  if (query.currency !== 'XTR') {
    return false
  }

  const match = SUPPORT_STARS_PAYLOAD.exec(query.invoicePayload.trim())
  if (!match) {
    return false
  }

  const amountFromPayload = Number.parseInt(match[2] ?? '', 10)
  if (!Number.isFinite(amountFromPayload) || amountFromPayload !== query.totalAmount) {
    return false
  }

  return allowedAmounts.includes(amountFromPayload)
}
