import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/membersDirectoryService', () => ({
  getMemberDetailEntry: vi.fn(),
  listMembersDirectory: vi.fn(),
}))

import { clearHubConfigCacheForTests } from '../../../lib/hubConfig'
import { getMemberDetailEntry, listMembersDirectory } from '../../../lib/membersDirectoryService'
import { resetRateLimitStoreForTests } from '../../../lib/rateLimit'
import { GET } from './index'

const authed = (url: string): APIContext => {
  const request = new Request(url)
  return { request, url: new URL(request.url) } as unknown as APIContext
}

describe('GET /api/members', () => {
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'token'
    process.env.TELEGRAM_CHAT_ID = '-1'
    process.env.TELEGRAM_WEBAPP_URL = 'https://example.com'
    clearHubConfigCacheForTests()
    vi.stubEnv('DEV_AUTH_USER', 'dev-local-agent')
    resetRateLimitStoreForTests()
    vi.mocked(getMemberDetailEntry).mockReset()
    vi.mocked(getMemberDetailEntry).mockRejectedValue(
      new Error('invalid input syntax for type uuid: "2"'),
    )
  })

  it('returns 400 when id is not a uuid and does not query', async () => {
    const response = await GET(authed('http://localhost/api/members?id=2'))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(getMemberDetailEntry).not.toHaveBeenCalled()
  })

  it.each([
    ['empty', 'id='],
    ['whitespace', 'id=%20'],
  ])('returns 400 when id is %s and does not list', async (_label, query) => {
    vi.mocked(listMembersDirectory).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    })

    const response = await GET(authed(`http://localhost/api/members?${query}`))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id is required' })
    expect(getMemberDetailEntry).not.toHaveBeenCalled()
    expect(listMembersDirectory).not.toHaveBeenCalled()
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('queries the member when id is uuid %s', async (memberId) => {
    vi.mocked(getMemberDetailEntry).mockResolvedValueOnce(null)

    const response = await GET(authed(`http://localhost/api/members?id=${memberId}`))

    expect(response.status).not.toBe(400)
    expect(getMemberDetailEntry).toHaveBeenCalledWith(memberId, expect.anything(), null)
  })

  it('queries the member with a trimmed id', async () => {
    vi.mocked(getMemberDetailEntry).mockResolvedValueOnce(null)
    const memberId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await GET(
      authed(`http://localhost/api/members?id=${encodeURIComponent(memberId)}`),
    )

    expect(response.status).not.toBe(400)
    expect(getMemberDetailEntry).toHaveBeenCalledWith(memberId.trim(), expect.anything(), null)
  })
})
