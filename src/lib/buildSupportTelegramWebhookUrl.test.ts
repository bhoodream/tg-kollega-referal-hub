import { describe, expect, it } from 'vitest'
import { buildSupportTelegramWebhookUrl } from './buildSupportTelegramWebhookUrl'

describe('buildSupportTelegramWebhookUrl', () => {
  it('appends support webhook path and strips trailing slash', () => {
    expect(buildSupportTelegramWebhookUrl('https://tr.example.com/')).toBe(
      'https://tr.example.com/api/support/telegram-webhook',
    )
  })

  it('rejects empty base url', () => {
    expect(() => buildSupportTelegramWebhookUrl('  ')).toThrow(/TELEGRAM_WEBAPP_URL/)
  })
})
