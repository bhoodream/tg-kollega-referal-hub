import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/referralService', () => ({
  createReferralRequest: vi.fn(),
  getReferralRequestForMember: vi.fn(),
  listAllReferralRequests: vi.fn(),
  listReferralRequests: vi.fn(),
  updateReferralRequestStatus: vi.fn(),
}))

import { clearHubConfigCacheForTests } from '../../../lib/hubConfig'
import { resetRateLimitStoreForTests } from '../../../lib/rateLimit'
import {
  createReferralRequest,
  getReferralRequestForMember,
  listReferralRequests,
  updateReferralRequestStatus,
} from '../../../lib/referralService'
import { GET, PATCH, POST } from './index'

const authed = (url: string, init?: RequestInit): APIContext => {
  const request = new Request(url, init)
  return { request, url: new URL(request.url) } as unknown as APIContext
}

const uuidSqlError = () => new Error('invalid input syntax for type uuid: "2"')

const referralRequest = {
  id: '1',
  public_id: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  opportunity: 'opportunity',
  candidate: 'candidate',
  profile: 'profile',
  status: 'new' as const,
}

describe('referral request public id routes', () => {
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'token'
    process.env.TELEGRAM_CHAT_ID = '-1'
    process.env.TELEGRAM_WEBAPP_URL = 'https://example.com'
    clearHubConfigCacheForTests()
    vi.stubEnv('DEV_AUTH_USER', 'dev-local-agent')
    resetRateLimitStoreForTests()
    vi.mocked(createReferralRequest).mockReset()
    vi.mocked(updateReferralRequestStatus).mockReset()
    vi.mocked(getReferralRequestForMember).mockReset()
    vi.mocked(listReferralRequests).mockReset()
    vi.mocked(createReferralRequest).mockRejectedValue(uuidSqlError())
    vi.mocked(updateReferralRequestStatus).mockRejectedValue(uuidSqlError())
  })

  it('returns the current user request for GET by public id', async () => {
    const requestId = '22222222-2222-4222-8222-222222222222'
    vi.mocked(getReferralRequestForMember).mockResolvedValueOnce({
      item: { ...referralRequest, public_id: requestId },
      direction: 'outgoing',
    })

    const response = await GET(authed(`http://localhost/api/referral-requests?id=${requestId}`))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      item: expect.objectContaining({ id: requestId, status: 'new' }),
      direction: 'outgoing',
    })
    expect(getReferralRequestForMember).toHaveBeenCalledWith(expect.anything(), requestId)
    expect(listReferralRequests).not.toHaveBeenCalled()
  })

  it('returns 404 for GET when the public id is foreign or unknown', async () => {
    const requestId = '33333333-3333-4333-8333-333333333333'
    vi.mocked(getReferralRequestForMember).mockResolvedValueOnce(null)

    const response = await GET(authed(`http://localhost/api/referral-requests?id=${requestId}`))

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
    expect(getReferralRequestForMember).toHaveBeenCalledWith(expect.anything(), requestId)
    expect(listReferralRequests).not.toHaveBeenCalled()
  })

  it('returns 400 for POST when opportunityId is not a uuid and does not query', async () => {
    const response = await POST(
      authed('http://localhost/api/referral-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunityId: '2' }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'opportunityId must be a uuid' })
    expect(createReferralRequest).not.toHaveBeenCalled()
  })

  it('returns 400 for PATCH when id is not a uuid and does not query', async () => {
    const response = await PATCH(
      authed('http://localhost/api/referral-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: '2', status: 'referred' }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(updateReferralRequestStatus).not.toHaveBeenCalled()
  })

  it('returns 400 for PATCH when id is a number and does not query', async () => {
    const response = await PATCH(
      authed('http://localhost/api/referral-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 2, status: 'referred' }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(updateReferralRequestStatus).not.toHaveBeenCalled()
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('creates a request when opportunityId is uuid %s', async (opportunityId) => {
    vi.mocked(createReferralRequest).mockResolvedValueOnce(referralRequest)

    const response = await POST(
      authed('http://localhost/api/referral-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunityId, message: 'hello' }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(createReferralRequest).toHaveBeenCalledWith(
      expect.anything(),
      opportunityId,
      'hello',
    )
  })

  it('creates a request with a trimmed opportunityId', async () => {
    vi.mocked(createReferralRequest).mockResolvedValueOnce(referralRequest)
    const opportunityId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await POST(
      authed('http://localhost/api/referral-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunityId, message: 'hello' }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(createReferralRequest).toHaveBeenCalledWith(
      expect.anything(),
      opportunityId.trim(),
      'hello',
    )
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('updates a request when id is uuid %s', async (requestId) => {
    vi.mocked(updateReferralRequestStatus).mockResolvedValueOnce(referralRequest)

    const response = await PATCH(
      authed('http://localhost/api/referral-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: requestId, status: 'referred' }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(updateReferralRequestStatus).toHaveBeenCalledWith(
      expect.anything(),
      requestId,
      'referred',
    )
  })

  it('updates a request with a trimmed id', async () => {
    vi.mocked(updateReferralRequestStatus).mockResolvedValueOnce(referralRequest)
    const requestId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await PATCH(
      authed('http://localhost/api/referral-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: requestId, status: 'referred' }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(updateReferralRequestStatus).toHaveBeenCalledWith(
      expect.anything(),
      requestId.trim(),
      'referred',
    )
  })
})
