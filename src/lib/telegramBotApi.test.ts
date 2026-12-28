import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./telegramConfig', () => ({
  getTelegramConfig: vi.fn(() => ({
    botToken: 'token',
    apiBaseUrl: 'https://api.telegram.org',
  })),
}))

vi.mock('./telegramFetch', () => ({
  telegramFetch: vi.fn(),
}))

import { telegramFetch } from './telegramFetch'
import { sendTelegramMessage } from './telegramBotApi'

const okResponse = (): Response =>
  new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

const lastSendBody = (): Record<string, unknown> => {
  const [, init] = vi.mocked(telegramFetch).mock.calls[0]
  return JSON.parse(String(init?.body)) as Record<string, unknown>
}

describe('sendTelegramMessage', () => {
  beforeEach(() => {
    vi.mocked(telegramFetch).mockReset()
    vi.mocked(telegramFetch).mockResolvedValue(okResponse())
  })

  it('omits parse_mode by default', async () => {
    await sendTelegramMessage({ chatId: 42, text: 'hello' })

    expect(lastSendBody()).toEqual({
      chat_id: 42,
      text: 'hello',
      disable_web_page_preview: true,
    })
  })

  it('passes parse_mode when HTML is requested', async () => {
    await sendTelegramMessage({ chatId: 42, text: '<b>hello</b>', parseMode: 'HTML' })

    expect(lastSendBody()).toEqual({
      chat_id: 42,
      text: '<b>hello</b>',
      disable_web_page_preview: true,
      parse_mode: 'HTML',
    })
  })
})
