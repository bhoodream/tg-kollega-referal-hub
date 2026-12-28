import { getOptionalEnv } from '@revolyutsiya/toolkit'
import { timingSafeEqual } from 'node:crypto'

export class TelegramWebhookAuthError extends Error {
  constructor(message = 'Invalid Telegram webhook secret') {
    super(message)
    this.name = 'TelegramWebhookAuthError'
  }
}

const secretsEqual = (actual: string, expected: string): boolean => {
  const actualBuf = Buffer.from(actual)
  const expectedBuf = Buffer.from(expected)
  if (actualBuf.length !== expectedBuf.length) {
    return false
  }
  return timingSafeEqual(actualBuf, expectedBuf)
}

export const assertTelegramWebhookSecret = (request: Request): void => {
  const expected = getOptionalEnv('TELEGRAM_WEBHOOK_SECRET')?.trim()
  if (!expected) {
    if (import.meta.env.PROD) {
      throw new TelegramWebhookAuthError('TELEGRAM_WEBHOOK_SECRET is required in production')
    }
    return
  }

  const actual = request.headers.get('x-telegram-bot-api-secret-token') ?? ''
  if (!secretsEqual(actual, expected)) {
    throw new TelegramWebhookAuthError()
  }
}
