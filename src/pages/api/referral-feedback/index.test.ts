import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/referralService', () => ({
  createReferralFeedback: vi.fn(),
  deleteReferralFeedback: vi.fn(),
  getReferralFeedback: vi.fn(),
  listEligibleFeedbackRequests: vi.fn(),
  listReferralFeedback: vi.fn(),
  updateReferralFeedback: vi.fn(),
}))

import { clearHubConfigCacheForTests } from '../../../lib/hubConfig'
import { resetRateLimitStoreForTests } from '../../../lib/rateLimit'
import {
  createReferralFeedback,
  deleteReferralFeedback,
  getReferralFeedback,
  listReferralFeedback,
  updateReferralFeedback,
} from '../../../lib/referralService'
import { DELETE, GET, PATCH, POST } from './index'

const feedback = {
  id: '1',
  public_id: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  request: 'request',
  author: 'author',
  author_side: 'referrer' as const,
  rating: 5,
  text: 'ok',
  would_recommend: true,
}

const authed = (url: string, init?: RequestInit): APIContext => {
  const request = new Request(url, init)
  return { request, url: new URL(request.url) } as unknown as APIContext
}

describe('referral feedback public id routes', () => {
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'token'
    process.env.TELEGRAM_CHAT_ID = '-1'
    process.env.TELEGRAM_WEBAPP_URL = 'https://example.com'
    clearHubConfigCacheForTests()
    vi.stubEnv('DEV_AUTH_USER', 'dev-local-agent')
    resetRateLimitStoreForTests()
    vi.mocked(getReferralFeedback).mockReset()
    vi.mocked(createReferralFeedback).mockReset()
    vi.mocked(updateReferralFeedback).mockReset()
    vi.mocked(deleteReferralFeedback).mockReset()
    vi.mocked(getReferralFeedback).mockResolvedValue(null)
    vi.mocked(createReferralFeedback).mockRejectedValue(
      new Error('invalid input syntax for type uuid: "2"'),
    )
    vi.mocked(updateReferralFeedback).mockRejectedValue(
      new Error('invalid input syntax for type uuid: "2"'),
    )
    vi.mocked(deleteReferralFeedback).mockRejectedValue(
      new Error('invalid input syntax for type uuid: "2"'),
    )
  })

  it('returns 400 for GET when id is not a uuid and does not query', async () => {
    const response = await GET(authed('http://localhost/api/referral-feedback?id=2'))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(getReferralFeedback).not.toHaveBeenCalled()
  })

  it('returns 400 for POST when requestId is not a uuid and does not query', async () => {
    const response = await POST(
      authed('http://localhost/api/referral-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: '2' }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'requestId must be a uuid' })
    expect(createReferralFeedback).not.toHaveBeenCalled()
  })

  it('returns 400 for PATCH when id is not a uuid and does not query', async () => {
    const response = await PATCH(
      authed('http://localhost/api/referral-feedback?id=2', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: 5, text: 'ok', wouldRecommend: true }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(updateReferralFeedback).not.toHaveBeenCalled()
  })

  it('returns 400 for DELETE when id is not a uuid and does not query', async () => {
    const response = await DELETE(
      authed('http://localhost/api/referral-feedback?id=2', { method: 'DELETE' }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id must be a uuid' })
    expect(deleteReferralFeedback).not.toHaveBeenCalled()
  })

  it.each([
    ['empty', 'id='],
    ['whitespace', 'id=%20'],
  ])('returns 400 for GET when id is %s and does not list', async (_label, query) => {
    vi.mocked(listReferralFeedback).mockResolvedValue({
      authored: { items: [], page: 1, pageSize: 20, total: 0 },
      aboutMe: { items: [], page: 1, pageSize: 20, total: 0 },
    })

    const response = await GET(authed(`http://localhost/api/referral-feedback?${query}`))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'id is required' })
    expect(getReferralFeedback).not.toHaveBeenCalled()
    expect(listReferralFeedback).not.toHaveBeenCalled()
  })

  it('returns 400 for POST when requestId is an object and does not query', async () => {
    const response = await POST(
      authed('http://localhost/api/referral-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: {} }),
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'requestId must be a uuid' })
    expect(createReferralFeedback).not.toHaveBeenCalled()
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('loads feedback when id is uuid %s', async (feedbackId) => {
    vi.mocked(getReferralFeedback).mockResolvedValueOnce(null)

    const response = await GET(
      authed(`http://localhost/api/referral-feedback?id=${feedbackId}`),
    )

    expect(response.status).not.toBe(400)
    expect(getReferralFeedback).toHaveBeenCalledWith(feedbackId)
  })

  it('loads feedback with a trimmed id', async () => {
    vi.mocked(getReferralFeedback).mockResolvedValueOnce(null)
    const feedbackId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await GET(
      authed(`http://localhost/api/referral-feedback?id=${encodeURIComponent(feedbackId)}`),
    )

    expect(response.status).not.toBe(400)
    expect(getReferralFeedback).toHaveBeenCalledWith(feedbackId.trim())
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('creates feedback when requestId is uuid %s', async (requestId) => {
    vi.mocked(createReferralFeedback).mockResolvedValueOnce(feedback)

    const response = await POST(
      authed('http://localhost/api/referral-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          rating: 5,
          text: 'ok',
          wouldRecommend: true,
        }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(createReferralFeedback).toHaveBeenCalledWith(expect.anything(), requestId, {
      rating: 5,
      text: 'ok',
      wouldRecommend: true,
    })
  })

  it('creates feedback with a trimmed requestId', async () => {
    vi.mocked(createReferralFeedback).mockResolvedValueOnce(feedback)
    const requestId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await POST(
      authed('http://localhost/api/referral-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          rating: 5,
          text: 'ok',
          wouldRecommend: true,
        }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(createReferralFeedback).toHaveBeenCalledWith(expect.anything(), requestId.trim(), {
      rating: 5,
      text: 'ok',
      wouldRecommend: true,
    })
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('updates feedback when id is uuid %s', async (feedbackId) => {
    vi.mocked(updateReferralFeedback).mockResolvedValueOnce(feedback)

    const response = await PATCH(
      authed(`http://localhost/api/referral-feedback?id=${feedbackId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: 5, text: 'ok', wouldRecommend: true }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(updateReferralFeedback).toHaveBeenCalledWith(expect.anything(), feedbackId, {
      rating: 5,
      text: 'ok',
      wouldRecommend: true,
    })
  })

  it('updates feedback with a trimmed id', async () => {
    vi.mocked(updateReferralFeedback).mockResolvedValueOnce(feedback)
    const feedbackId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await PATCH(
      authed(`http://localhost/api/referral-feedback?id=${encodeURIComponent(feedbackId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: 5, text: 'ok', wouldRecommend: true }),
      }),
    )

    expect(response.status).not.toBe(400)
    expect(updateReferralFeedback).toHaveBeenCalledWith(expect.anything(), feedbackId.trim(), {
      rating: 5,
      text: 'ok',
      wouldRecommend: true,
    })
  })

  it.each([
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE',
  ])('deletes feedback when id is uuid %s', async (feedbackId) => {
    vi.mocked(deleteReferralFeedback).mockResolvedValueOnce(undefined)

    const response = await DELETE(
      authed(`http://localhost/api/referral-feedback?id=${feedbackId}`, { method: 'DELETE' }),
    )

    expect(response.status).not.toBe(400)
    expect(deleteReferralFeedback).toHaveBeenCalledWith(expect.anything(), feedbackId)
  })

  it('deletes feedback with a trimmed id', async () => {
    vi.mocked(deleteReferralFeedback).mockResolvedValueOnce(undefined)
    const feedbackId = ' 11111111-1111-4111-8111-111111111111 '

    const response = await DELETE(
      authed(`http://localhost/api/referral-feedback?id=${encodeURIComponent(feedbackId)}`, {
        method: 'DELETE',
      }),
    )

    expect(response.status).not.toBe(400)
    expect(deleteReferralFeedback).toHaveBeenCalledWith(expect.anything(), feedbackId.trim())
  })
})
