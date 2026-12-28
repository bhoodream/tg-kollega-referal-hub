import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../lib/apiClient'
import { createTestQueryClient } from '../test/queryTestUtils'
import { QueryClientProvider } from '@tanstack/react-query'
import React from 'react'
import { useDictionaryOptions } from './useDictionaryOptions'

vi.mock('../lib/apiClient', () => ({
  apiFetch: vi.fn(),
}))

const mockedApiFetch = vi.mocked(apiFetch)

const createWrapper = (client = createTestQueryClient()) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client }, children)
  }

describe('useDictionaryOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads dictionary items for the given type', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      items: [{ id: '1', name: 'React' }],
    })

    const { result } = renderHook(() => useDictionaryOptions({ type: 'skills', search: '' }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(mockedApiFetch).toHaveBeenCalledWith('/api/dictionaries/skills')
    expect(result.current.items).toEqual([{ id: '1', name: 'React' }])
  })

  it('passes search query to the dictionary endpoint', async () => {
    mockedApiFetch.mockResolvedValue({ items: [] })

    const { result } = renderHook(
      () => useDictionaryOptions({ type: 'roles', search: 'backend', debounceMs: 50 }),
      { wrapper: createWrapper() },
    )

    await waitFor(() => {
      expect(mockedApiFetch).toHaveBeenCalledWith('/api/dictionaries/roles?search=backend')
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
  })

  it('creates a dictionary item and refetches items', async () => {
    mockedApiFetch
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValueOnce({ item: { id: '2', name: 'Go' } })
      .mockResolvedValueOnce({ items: [{ id: '2', name: 'Go' }] })

    const { result } = renderHook(() => useDictionaryOptions({ type: 'skills', search: '' }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    const created = await result.current.createItem('Go')

    expect(created).toEqual({ id: '2', name: 'Go' })
    expect(mockedApiFetch).toHaveBeenCalledWith('/api/dictionaries/skills', {
      method: 'POST',
      body: { name: 'Go' },
    })
    await waitFor(() => {
      expect(result.current.items).toEqual([{ id: '2', name: 'Go' }])
    })
  })

  it('returns null when create name is empty', async () => {
    mockedApiFetch.mockResolvedValueOnce({ items: [] })

    const { result } = renderHook(() => useDictionaryOptions({ type: 'skills', search: '' }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    const created = await result.current.createItem('   ')

    expect(created).toBeNull()
    expect(mockedApiFetch).toHaveBeenCalledTimes(1)
  })
})
