import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  assertTelegramWebhookSecret,
  TelegramWebhookAuthError,
} from './telegramWebhookSecret'

describe('assertTelegramWebhookSecret', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = { ...envBackup }
    delete process.env.TELEGRAM_WEBHOOK_SECRET
    vi.stubEnv('PROD', false)
  })

  afterEach(() => {
    process.env = envBackup
    vi.unstubAllEnvs()
  })

  it('allows requests without secret in non-production', () => {
    expect(() =>
      assertTelegramWebhookSecret(new Request('https://example.com', { method: 'POST' })),
    ).not.toThrow()
  })

  it('rejects missing secret in production', async () => {
    vi.stubEnv('PROD', true)
    vi.resetModules()
    const { assertTelegramWebhookSecret: assertProd } = await import('./telegramWebhookSecret')
    expect(() =>
      assertProd(new Request('https://example.com', { method: 'POST' })),
    ).toThrow(/TELEGRAM_WEBHOOK_SECRET is required in production/)
  })

  it('rejects mismatched secret token header', () => {
    process.env.TELEGRAM_WEBHOOK_SECRET = 'expected-secret'
    expect(() =>
      assertTelegramWebhookSecret(
        new Request('https://example.com', {
          method: 'POST',
          headers: { 'x-telegram-bot-api-secret-token': 'wrong' },
        }),
      ),
    ).toThrow(TelegramWebhookAuthError)
  })

  it('accepts matching secret token header', () => {
    process.env.TELEGRAM_WEBHOOK_SECRET = 'expected-secret'
    expect(() =>
      assertTelegramWebhookSecret(
        new Request('https://example.com', {
          method: 'POST',
          headers: { 'x-telegram-bot-api-secret-token': 'expected-secret' },
        }),
      ),
    ).not.toThrow()
  })
})
