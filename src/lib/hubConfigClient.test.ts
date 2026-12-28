import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./apiClient', () => ({
  apiFetch: vi.fn(),
}))

import { apiFetch } from './apiClient'
import { fetchHubPublicConfig, resetHubPublicConfigCache } from './hubConfigClient'

const mockedApiFetch = vi.mocked(apiFetch)

describe('hubConfigClient', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset()
    resetHubPublicConfigCache()
  })

  it('deduplicates concurrent config fetches', async () => {
    mockedApiFetch.mockResolvedValue({ readonly: false })

    const [first, second] = await Promise.all([
      fetchHubPublicConfig(),
      fetchHubPublicConfig(),
    ])

    expect(first).toEqual({ readonly: false })
    expect(second).toEqual({ readonly: false })
    expect(mockedApiFetch).toHaveBeenCalledTimes(1)
  })
})
