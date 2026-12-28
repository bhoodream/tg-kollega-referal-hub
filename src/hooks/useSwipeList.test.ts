import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useSwipeList } from './useSwipeList'

describe('useSwipeList', () => {
  it('loads all items once and resets page to 1', async () => {
    const fetchList = vi.fn().mockResolvedValue({
      items: [1, 2, 3, 4, 5],
      total: 5,
    })

    const { result } = renderHook(() =>
      useSwipeList({
        fetchList,
      }),
    )

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(fetchList).toHaveBeenCalledTimes(1)
    expect(result.current.items).toEqual([1, 2, 3, 4, 5])
    expect(result.current.page).toBe(1)
  })

  it('clamps page changes to available slides', async () => {
    const fetchList = vi.fn().mockResolvedValue({
      items: [1, 2, 3, 4],
      total: 4,
    })

    const { result } = renderHook(() =>
      useSwipeList({
        fetchList,
        pageSize: 3,
      }),
    )

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    act(() => {
      result.current.setPage(99)
    })

    expect(result.current.page).toBe(2)
  })
})
