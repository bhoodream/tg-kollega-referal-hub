import { beforeEach, describe, expect, it, vi } from 'vitest'

const { upsertMemberByTelegramId } = vi.hoisted(() => ({
  upsertMemberByTelegramId: vi.fn(),
}))

vi.mock('./memberService', () => ({
  upsertMemberByTelegramId,
  ensureMemberBothRole: vi.fn(async (member: { id: string }) => member),
}))

vi.mock('./profileService', () => ({
  getProfileForMember: vi.fn(async () => null),
}))

import { authenticateRequest } from './apiAuth'

describe('authenticateRequest dev stub', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    delete process.env.DEV_AUTH_USER
    delete process.env.DEV_AUTH_NAME
    upsertMemberByTelegramId.mockReset()
  })

  it('returns a synthetic member on localhost without Telegram or Directus', async () => {
    vi.stubEnv('DEV_AUTH_USER', 'dev-local-agent')
    vi.stubEnv('DEV_AUTH_NAME', 'Dev')

    const session = await authenticateRequest({
      request: new Request('http://localhost/api/auth/session'),
    } as import('astro').APIContext)

    expect(session.member).toMatchObject({
      id: 'dev-local-agent',
      telegram_id: 0,
      display_name: 'Dev',
      role: 'both',
      is_active: true,
    })
    expect(session.initData).toBe('dev-stub')
    expect(upsertMemberByTelegramId).not.toHaveBeenCalled()
  })
})
