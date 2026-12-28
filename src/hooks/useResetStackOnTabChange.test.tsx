import React from 'react'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AppTab } from '../lib/constants'
import { AppStackProvider, useAppStackContext } from '../context/AppStackContext'
import { schedulePendingStackEntry } from '../lib/pendingStackNavigation'
import { useResetStackOnTabChange } from './useResetStackOnTabChange'

const useStackWithTabReset = (tab: AppTab) => {
  const stack = useAppStackContext()
  useResetStackOnTabChange(tab)
  return stack
}

describe('useResetStackOnTabChange', () => {
  it('clears stack when tab changes', () => {
    let tab: AppTab = 'opportunities'
    const { result, rerender } = renderHook(() => useStackWithTabReset(tab), {
      wrapper: ({ children }) => <AppStackProvider>{children}</AppStackProvider>,
    })

    act(() => {
      result.current.push({ id: 'opportunity', opportunityId: '1' })
    })
    expect(result.current.isEmpty).toBe(false)

    tab = 'requests'
    rerender()

    expect(result.current.isEmpty).toBe(true)
  })

  it('opens pending stack entry after tab change', () => {
    let tab: AppTab = 'opportunities'
    const { result, rerender } = renderHook(() => useStackWithTabReset(tab), {
      wrapper: ({ children }) => <AppStackProvider>{children}</AppStackProvider>,
    })

    schedulePendingStackEntry({
      id: 'request',
      requestId: 'req-1',
      direction: 'outgoing',
    })

    tab = 'requests'
    rerender()

    expect(result.current.top).toEqual({
      id: 'request',
      requestId: 'req-1',
      direction: 'outgoing',
    })
  })
})
