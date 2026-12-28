import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildTelegramInitData } from './buildTelegramInitData'
import { clearHubConfigCacheForTests } from './hubConfig'
import { clearMembershipCacheForTests } from './verifyChatMembership'

const BOT_TOKEN = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11'

vi.mock('./memberService', () => ({
  upsertMemberByTelegramId: vi.fn(async () => ({
    id: 'member-1',
    telegram_id: 42,
    is_active: true,
    role: 'both',
  })),
  ensureMemberBothRole: vi.fn(async (member: { id: string }) => member),
}))

vi.mock('./profileService', () => ({
  getProfileForMember: vi.fn(async () => null),
}))

vi.mock('./verifyChatMembership', async () => {
  const actual = await vi.importActual<typeof import('./verifyChatMembership')>(
    './verifyChatMembership',
  )
  return {
    ...actual,
    verifyChatMembership: vi.fn(async () => undefined),
  }
})

const createContext = (
  initData: string,
  options?: { useQueryParam?: boolean },
): import('astro').APIContext => {
  const url = options?.useQueryParam
    ? `https://example.com/api/profile/cv/download?telegram_init_data=${encodeURIComponent(initData)}`
    : 'https://example.com/api/auth/session'

  return {
    request: new Request(url, {
      headers: options?.useQueryParam ? {} : { 'x-telegram-init-data': initData },
    }),
  } as import('astro').APIContext
}

describe('authenticateRequest', () => {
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
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    clearMembershipCacheForTests()
    vi.clearAllMocks()
  })

  it('accepts valid initData from header', async () => {
    const { authenticateRequest } = await import('./apiAuth')
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })
    await expect(authenticateRequest(createContext(initData))).resolves.toMatchObject({
      initData,
    })
  })

  it('accepts initData from query param for browser downloads', async () => {
    const { authenticateRequest } = await import('./apiAuth')
    const initData = await buildTelegramInitData({ botToken: BOT_TOKEN })
    await expect(
      authenticateRequest(createContext(initData, { useQueryParam: true })),
    ).resolves.toMatchObject({
      initData,
    })
  })
})
