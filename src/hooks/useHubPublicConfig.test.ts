import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HubPublicConfig } from '../lib/hubConfig'
import { getDefaultHubPublicPolicies, getDefaultSupportPublicConfig } from '../lib/hubConfig'
import { useHubPublicConfig } from './useHubPublicConfig'

const defaultPolicies = getDefaultHubPublicPolicies()

const offlineFallback: HubPublicConfig = {
  branding: {
    name: 'Test Hub',
    tagline: 'Tagline',
    greeting: 'Hello',
  },
  appMode: 'normal',
  readonly: false,
  policies: defaultPolicies,
  support: getDefaultSupportPublicConfig(),
}

const updatedFallback: HubPublicConfig = {
  ...offlineFallback,
  branding: {
    ...offlineFallback.branding,
    name: 'Updated Hub',
  },
}

vi.mock('../lib/hubConfigClient', () => ({
  fetchHubPublicConfig: vi.fn(),
}))

import { fetchHubPublicConfig } from '../lib/hubConfigClient'

const mockedFetchHubPublicConfig = vi.mocked(fetchHubPublicConfig)

describe('useHubPublicConfig', () => {
  beforeEach(() => {
    mockedFetchHubPublicConfig.mockReset()
  })

  afterEach(() => {
    document.removeEventListener('astro:page-load', () => undefined)
  })

  it('starts with fallback from server props', () => {
    mockedFetchHubPublicConfig.mockRejectedValue(new Error('offline'))

    const { result } = renderHook(() => useHubPublicConfig(offlineFallback))

    expect(result.current.branding.name).toBe('Test Hub')
    expect(result.current.appMode).toBe('normal')
  })

  it('keeps fallback when config API is unavailable', async () => {
    mockedFetchHubPublicConfig.mockRejectedValue(new Error('offline'))

    const { result } = renderHook(() => useHubPublicConfig(offlineFallback))

    await waitFor(() => {
      expect(mockedFetchHubPublicConfig).toHaveBeenCalledTimes(1)
    })

    expect(result.current.branding.name).toBe('Test Hub')
  })

  it('updates from config API when available', async () => {
    mockedFetchHubPublicConfig.mockResolvedValue(updatedFallback)

    const { result } = renderHook(() => useHubPublicConfig(offlineFallback))

    await waitFor(() => {
      expect(result.current.branding.name).toBe('Updated Hub')
    })
  })

  it('syncs fallback changes on astro navigation', async () => {
    mockedFetchHubPublicConfig.mockRejectedValue(new Error('offline'))

    const { result, rerender } = renderHook(
      ({ fallback }) => useHubPublicConfig(fallback),
      { initialProps: { fallback: offlineFallback } },
    )

    rerender({ fallback: updatedFallback })

    await act(async () => {
      document.dispatchEvent(new Event('astro:page-load'))
    })

    expect(result.current.branding.name).toBe('Updated Hub')
  })
})
