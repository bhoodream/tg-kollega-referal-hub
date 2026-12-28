import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./apiClient', () => ({
  apiFetch: vi.fn(),
}))

import { apiFetch } from './apiClient'
import { fetchSession, resetSessionCache } from './sessionClient'

const mockedApiFetch = vi.mocked(apiFetch)

describe('sessionClient', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset()
    resetSessionCache()
  })

  it('deduplicates concurrent session fetches for the same initData', async () => {
    mockedApiFetch.mockResolvedValue({ member: { id: '1' } })

    const [first, second] = await Promise.all([
      fetchSession({ initData: 'same-init-data' }),
      fetchSession({ initData: 'same-init-data' }),
    ])

    expect(first).toEqual({ member: { id: '1' } })
    expect(second).toEqual({ member: { id: '1' } })
    expect(mockedApiFetch).toHaveBeenCalledTimes(1)
  })
})
