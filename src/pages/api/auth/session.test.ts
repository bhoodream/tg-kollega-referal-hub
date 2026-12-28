import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/memberService', () => ({
  upsertMemberByTelegramId: vi.fn(async () => ({
    id: 'member-1',
    public_id: 'member-pub-1',
    telegram_id: 900000001,
    display_name: 'Демо Тестов',
    is_active: true,
    role: 'both',
  })),
  ensureMemberBothRole: vi.fn(async (member: { id: string }) => member),
}))

vi.mock('../../../lib/profileService', () => ({
  getProfileForMember: vi.fn(async () => null),
}))

vi.mock('../../../lib/verifyChatMembership', async () => {
  const actual = await vi.importActual<typeof import('../../../lib/verifyChatMembership')>(
    '../../../lib/verifyChatMembership',
  )
  return {
    ...actual,
    verifyChatMembership: vi.fn(async () => undefined),
  }
})

import { buildTelegramInitData } from '../../../lib/buildTelegramInitData'
import { clearHubConfigCacheForTests } from '../../../lib/hubConfig'
import { upsertMemberByTelegramId } from '../../../lib/memberService'
import { resetRateLimitStoreForTests } from '../../../lib/rateLimit'
import {
  clearMembershipCacheForTests,
  verifyChatMembership,
} from '../../../lib/verifyChatMembership'
import { POST } from './session'

const BOT_TOKEN = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11'

const postSession = async (init?: RequestInit): Promise<Response> => {
  const request = new Request('http://localhost/api/auth/session', {
    method: 'POST',
    ...init,
  })
  return POST({ request, url: new URL(request.url) } as unknown as APIContext)
}

const expectClientError = async (response: Response) => {
  expect(response.status).toBe(400)
  const payload = (await response.json()) as { error?: unknown }
  expect(typeof payload.error).toBe('string')
  expect(String(payload.error).length).toBeGreaterThan(0)
  expect(String(payload.error)).not.toMatch(/stack|sql|syntaxerror|internal server error/i)
}

describe('POST /api/auth/session', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = {
      ...envBackup,
      TR_APP_MODE: 'normal',
      TELEGRAM_BOT_TOKEN: BOT_TOKEN,
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
    }
    clearHubConfigCacheForTests()
    clearMembershipCacheForTests()
    resetRateLimitStoreForTests()
    vi.mocked(upsertMemberByTelegramId).mockClear()
    vi.mocked(verifyChatMembership).mockReset()
    vi.mocked(verifyChatMembership).mockResolvedValue(undefined)
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    clearMembershipCacheForTests()
  })

  it('returns 400 for an empty body', async () => {
    const response = await postSession()

    await expectClientError(response)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns 400 for an empty JSON body string', async () => {
    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: '',
    })

    await expectClientError(response)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns 400 for broken JSON', async () => {
    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: '{not-json',
    })

    await expectClientError(response)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns 500-class when reading the request body fails internally', async () => {
    const request = new Request('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: 'unused' }),
    })
    vi.spyOn(request, 'json').mockRejectedValue(new TypeError('body stream failed'))

    const response = await POST({ request, url: new URL(request.url) } as unknown as APIContext)

    expect(response.status).toBeGreaterThanOrEqual(500)
    expect(response.status).toBeLessThan(600)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it.each([
    ['missing initData', {}],
    ['empty initData', { initData: '' }],
    ['whitespace initData', { initData: '   ' }],
    ['non-string initData', { initData: 1 }],
    ['null body', null],
  ])('returns 400 when required fields are %s', async (_label, body) => {
    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    await expectClientError(response)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns the session for a valid initData request', async () => {
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })

    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      member: expect.objectContaining({
        id: 'member-pub-1',
        telegram_id: 900000001,
        display_name: 'Демо Тестов',
      }),
      profile: null,
      photoUrl: null,
    })
    expect(upsertMemberByTelegramId).toHaveBeenCalled()
  })

  it('returns 5xx when Telegram membership API is unavailable', async () => {
    const actual = await vi.importActual<typeof import('../../../lib/verifyChatMembership')>(
      '../../../lib/verifyChatMembership',
    )
    vi.mocked(verifyChatMembership).mockImplementation(actual.verifyChatMembership)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'))
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })

    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    })

    expect(response.status).toBe(503)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns 5xx when Telegram membership API responds with 5xx', async () => {
    const actual = await vi.importActual<typeof import('../../../lib/verifyChatMembership')>(
      '../../../lib/verifyChatMembership',
    )
    vi.mocked(verifyChatMembership).mockImplementation(actual.verifyChatMembership)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error_code: 500, description: 'Internal Server Error' }), {
        status: 500,
      }),
    )
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })

    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    })

    expect(response.status).toBe(503)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns 503 when Telegram membership API responds with JSON null', async () => {
    const actual = await vi.importActual<typeof import('../../../lib/verifyChatMembership')>(
      '../../../lib/verifyChatMembership',
    )
    vi.mocked(verifyChatMembership).mockImplementation(actual.verifyChatMembership)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('null', { status: 200 }))
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })

    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    })

    expect(response.status).toBe(503)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })

  it('returns 403 when Telegram reports the user is not a chat member', async () => {
    const actual = await vi.importActual<typeof import('../../../lib/verifyChatMembership')>(
      '../../../lib/verifyChatMembership',
    )
    vi.mocked(verifyChatMembership).mockImplementation(actual.verifyChatMembership)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, result: { status: 'left' } }), { status: 200 }),
    )
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })

    const response = await postSession({
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    })

    expect(response.status).toBe(403)
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })
})
