import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/opportunityDetailService', () => ({
  getOpportunityForViewer: vi.fn(),
}))

vi.mock('../../../lib/opportunityService', () => ({
  createOpportunity: vi.fn(),
  deleteOpportunity: vi.fn(),
  listOpportunities: vi.fn(),
  updateOpportunity: vi.fn(),
}))

vi.mock('../../../lib/referralService', () => ({
  listLatestRequestStatusByOpportunityForCandidate: vi.fn(),
}))

import { clearHubConfigCacheForTests } from '../../../lib/hubConfig'
import { getOpportunityForViewer } from '../../../lib/opportunityDetailService'
import { deleteOpportunity, listOpportunities, updateOpportunity } from '../../../lib/opportunityService'
import { resetRateLimitStoreForTests } from '../../../lib/rateLimit'
import { listLatestRequestStatusByOpportunityForCandidate } from '../../../lib/referralService'
import { DELETE, GET, PATCH } from './index'

const authed = (url: string, init?: RequestInit): APIContext => {
  const request = new Request(url, init)
  return { request, url: new URL(request.url) } as unknown as APIContext
}

const uuidSqlError = () => new Error('invalid input syntax for type uuid: "2"')

const publishedOpportunity = {
  id: '1',
  public_id: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  referrer: 'referrer',
  company: 'company',
  title: 'Backend',
  status: 'published' as const,
}

describe('opportunity public id routes', () => {
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'token'
    process.env.TELEGRAM_CHAT_ID = '-1'
    process.env.TELEGRAM_WEBAPP_URL = 'https://example.com'
    clearHubConfigCacheForTests()
    vi.stubEnv('DEV_AUTH_USER', 'dev-local-agent')
    resetRateLimitStoreForTests()
    vi.mocked(getOpportunityForViewer).mockReset()
    vi.mocked(updateOpportunity).mockReset()
    vi.mocked(deleteOpportunity).mockReset()
    vi.mocked(getOpportunityForViewer).mockRejectedValue(uuidSqlError())
    vi.mocked(updateOpportunity).mockRejectedValue(uuidSqlError())
    vi.mocked(deleteOpportunity).mockRejectedValue(uuidSqlError())
  })

  it('returns 400 for GET when id is not a uuid and does not query', async () => {
    const response = await GET(authed('http://localhost/api/opportunities?id=2'))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(getOpportunityForViewer).not.toHaveBeenCalled()
  })

  it('returns 400 for PATCH when id is not a uuid and does not query', async () => {
    const response = await PATCH(
      authed('http://localhost/api/opportunities?id=2', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Backend' }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(updateOpportunity).not.toHaveBeenCalled()
  })

  it('returns 400 for DELETE when id is not a uuid and does not query', async () => {
    const response = await DELETE(authed('http://localhost/api/opportunities?id=2', {
      method: 'DELETE',
    }))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(deleteOpportunity).not.toHaveBeenCalled()
  })

  it.each([
    ['empty', 'id='],
    ['whitespace', 'id=%20'],
  ])('returns 400 for GET when id is %s and does not list', async (_label, query) => {
    vi.mocked(listOpportunities).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    })
    vi.mocked(listLatestRequestStatusByOpportunityForCandidate).mockResolvedValue({})

    const response = await GET(authed(`http://localhost/api/opportunities?${query}`))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id is required' })
    expect(getOpportunityForViewer).not.toHaveBeenCalled()
    expect(listOpportunities).not.toHaveBeenCalled()
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('queries the opportunity when id is uuid %s', async (opportunityId) => {
    vi.mocked(getOpportunityForViewer).mockResolvedValueOnce(null)

    const response = await GET(authed(`http://localhost/api/opportunities?id=${opportunityId}`))

    expect(response.status).not.toBe(400)
    expect(getOpportunityForViewer).toHaveBeenCalledWith(
      expect.anything(),
      null,
      opportunityId,
    )
  })

  it('queries the opportunity with a trimmed id', async () => {
    vi.mocked(getOpportunityForViewer).mockResolvedValueOnce(null)
    const opportunityId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await GET(
      authed(`http://localhost/api/opportunities?id=${encodeURIComponent(opportunityId)}`),
    )

    expect(response.status).not.toBe(400)
    expect(getOpportunityForViewer).toHaveBeenCalledWith(
      expect.anything(),
      null,
      opportunityId.trim(),
    )
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('updates the opportunity when id is uuid %s', async (opportunityId) => {
    vi.mocked(updateOpportunity).mockResolvedValueOnce(publishedOpportunity)

    const response = await PATCH(
      authed(`http://localhost/api/opportunities?id=${opportunityId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Backend' }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(updateOpportunity).toHaveBeenCalledWith(
      expect.anything(),
      opportunityId,
      expect.objectContaining({ title: 'Backend' }),
    )
  })

  it('updates the opportunity with a trimmed id', async () => {
    vi.mocked(updateOpportunity).mockResolvedValueOnce(publishedOpportunity)
    const opportunityId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await PATCH(
      authed(`http://localhost/api/opportunities?id=${encodeURIComponent(opportunityId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Backend' }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(updateOpportunity).toHaveBeenCalledWith(
      expect.anything(),
      opportunityId.trim(),
      expect.objectContaining({ title: 'Backend' }),
    )
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('deletes the opportunity when id is uuid %s', async (opportunityId) => {
    vi.mocked(deleteOpportunity).mockResolvedValueOnce(undefined)

    const response = await DELETE(
      authed(`http://localhost/api/opportunities?id=${opportunityId}`, { method: 'DELETE' }),
    )

    expect(response.status).not.toBe(400)
    expect(deleteOpportunity).toHaveBeenCalledWith(expect.anything(), opportunityId)
  })

  it('deletes the opportunity with a trimmed id', async () => {
    vi.mocked(deleteOpportunity).mockResolvedValueOnce(undefined)
    const opportunityId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await DELETE(
      authed(`http://localhost/api/opportunities?id=${encodeURIComponent(opportunityId)}`, {
        method: 'DELETE',
      }),
    )

    expect(response.status).not.toBe(400)
    expect(deleteOpportunity).toHaveBeenCalledWith(expect.anything(), opportunityId.trim())
  })
})
