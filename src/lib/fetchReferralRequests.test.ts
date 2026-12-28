import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from './apiClient'

vi.mock('./apiClient', async () => {
  const actual = await vi.importActual<typeof import('./apiClient')>('./apiClient')
  return {
    ...actual,
    apiFetch: vi.fn(),
  }
})

import { apiFetch } from './apiClient'
import { fetchReferralRequestById, fetchReferralRequestLookup } from './fetchReferralRequests'

const mockedApiFetch = vi.mocked(apiFetch)
const requestId = '22222222-2222-4222-8222-222222222222'
const requestItem = { id: requestId, status: 'completed' as const }

describe('fetchReferralRequestLookup', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset()
  })

  it('loads the current user request by public id', async () => {
    mockedApiFetch.mockResolvedValueOnce({ item: requestItem, direction: 'outgoing' })

    await expect(fetchReferralRequestLookup(requestId)).resolves.toEqual({
      item: requestItem,
      direction: 'outgoing',
    })
    expect(mockedApiFetch).toHaveBeenCalledWith(`/api/referral-requests?id=${requestId}`)
  })

  it('returns null when the public id is foreign or unknown', async () => {
    mockedApiFetch.mockRejectedValueOnce(new ApiClientError('Not found', 404))

    await expect(fetchReferralRequestLookup(requestId)).resolves.toBeNull()
  })
})

describe('fetchReferralRequestById', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset()
  })

  it('resolves by public id instead of filtering a paginated list', async () => {
    mockedApiFetch.mockResolvedValueOnce({ item: requestItem, direction: 'incoming' })

    await expect(fetchReferralRequestById('incoming', requestId)).resolves.toEqual(requestItem)
    expect(mockedApiFetch).toHaveBeenCalledWith(`/api/referral-requests?id=${requestId}`)
    expect(mockedApiFetch).not.toHaveBeenCalledWith(
      expect.stringContaining('pageSize='),
    )
  })
})
