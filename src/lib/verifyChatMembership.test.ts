import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearHubConfigCacheForTests } from './hubConfig'
import { clearTelegramFetchAgentForTests } from './telegramFetch'
import { clearTelegramProxyConfigCacheForTests } from './telegramProxy'
import {
  ChatMembershipError,
  clearMembershipCacheForTests,
  verifyChatMembership,
} from './verifyChatMembership'

describe('verifyChatMembership', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearHubConfigCacheForTests()
    clearMembershipCacheForTests()
    clearTelegramProxyConfigCacheForTests()
    clearTelegramFetchAgentForTests()
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: 'token',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
    }
    delete process.env.TELEGRAM_HTTPS_PROXY
    delete process.env.HTTPS_PROXY
    delete process.env.HTTP_PROXY
    vi.stubEnv('PROD', false)
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    clearMembershipCacheForTests()
    clearTelegramProxyConfigCacheForTests()
    clearTelegramFetchAgentForTests()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('skips Telegram API when dev init data is configured via import.meta.env', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', 'auth_date=1&hash=abc&user=%7B%22id%22%3A1%7D')
    clearHubConfigCacheForTests()
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    await verifyChatMembership('token', '-1', 42)

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('calls Telegram API when dev init data is not configured', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), { status: 200 }),
    )

    await verifyChatMembership('token', '-1', 42)

    expect(globalThis.fetch).toHaveBeenCalledOnce()
  })

  it('throws ChatMembershipError when Telegram API is unreachable', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'))

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toThrow(
      'Failed to verify chat membership',
    )
  })

  it('throws misconfigured when Telegram reports chat not found', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: false,
          error_code: 400,
          description: 'Bad Request: chat not found',
        }),
        { status: 200 },
      ),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      message: 'Chat membership check misconfigured: chat not found',
      status: 503,
    })
  })

  it('returns 503 when Telegram reports the bot is not a chat member', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: false,
          error_code: 403,
          description: 'Forbidden: bot is not a member of the supergroup chat',
        }),
        { status: 403 },
      ),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      message: 'Chat membership check misconfigured: bot is not in the chat',
      status: 503,
    })
  })

  it('returns 403 when Telegram confirms the user is not a chat member', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, result: { status: 'left' } }), { status: 200 }),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      message: 'User is not a chat member',
      status: 403,
    })
  })

  it('does not cache unavailable membership checks and retries as 503', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(
          JSON.stringify({ ok: false, error_code: 500, description: 'Internal Server Error' }),
          { status: 200 },
        ),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('returns 503 when Telegram responds with JSON null', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('null', { status: 200 }))

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      message: 'Failed to verify chat membership',
      status: 503,
    })
  })

  it('redacts proxy credentials when logging a membership fetch failure', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    process.env.TELEGRAM_HTTPS_PROXY =
      'http://proxy-user:proxy-secret@127.0.0.1:9/proxy?token=query-secret'
    clearHubConfigCacheForTests()
    clearTelegramProxyConfigCacheForTests()
    clearTelegramFetchAgentForTests()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const telegramFetchModule = await import('./telegramFetch')
    vi.spyOn(telegramFetchModule, 'telegramFetch').mockRejectedValue(
      Object.assign(
        new TypeError(
          'fetch failed: http://proxy-user:proxy-secret@127.0.0.1:9/proxy?token=query-secret',
        ),
        { code: 'ECONNREFUSED' },
      ),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })

    expect(errorSpy).toHaveBeenCalled()
    const logged = JSON.stringify(errorSpy.mock.calls)
    expect(logged).not.toContain('proxy-user')
    expect(logged).not.toContain('proxy-secret')
    expect(logged).not.toContain('query-secret')
  })

  it('returns 503 and does not cache when Telegram ok is the string false', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(JSON.stringify({ ok: 'false', result: { status: 'member' } }), { status: 200 }),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('returns 503 and does not cache when Telegram ok is missing', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(JSON.stringify({ result: { status: 'member' } }), { status: 200 }),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('redacts Telegram API base URL credentials and query when logging a membership failure', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    process.env.TELEGRAM_API_BASE_URL =
      'https://tg-user:tg-secret@api.telegram.org/botapi?token=query-secret'
    clearHubConfigCacheForTests()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'))

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })

    expect(errorSpy).toHaveBeenCalled()
    const logged = JSON.stringify(errorSpy.mock.calls)
    expect(logged).not.toContain('tg-user')
    expect(logged).not.toContain('tg-secret')
    expect(logged).not.toContain('query-secret')
    expect(logged).toContain('https://api.telegram.org/botapi')
  })

  it('returns 503 when Telegram description is not a string', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error_code: 400, description: 123 }), {
        status: 200,
      }),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      message: 'Failed to verify chat membership',
      status: 503,
    })
  })

  it('returns 503 when restricted membership omits is_member', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, result: { status: 'restricted' } }), { status: 200 }),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
  })

  it('returns 503 when restricted is_member is not a boolean', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ ok: true, result: { status: 'restricted', is_member: 'true' } }),
        { status: 200 },
      ),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
  })

  it('returns 503 when Telegram reports unknown status banned', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(JSON.stringify({ ok: true, result: { status: 'banned' } }), { status: 200 }),
    )

    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    await expect(verifyChatMembership('token', '-1', 42)).rejects.toMatchObject({
      name: 'ChatMembershipError',
      status: 503,
    })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('uses custom Telegram API base URL when provided', async () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
    clearHubConfigCacheForTests()
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, result: { status: 'member' } }), { status: 200 }),
    )

    await verifyChatMembership('token', '-1001', 42, 'https://telegram-proxy.example')

    expect(fetchSpy).toHaveBeenCalledWith(
      new URL('https://telegram-proxy.example/bottoken/getChatMember'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ chat_id: '-1001', user_id: 42 }),
      }),
    )
  })
})
