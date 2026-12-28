import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useAppTab } from './useAppTab'

describe('useAppTab', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('starts with initial tab', () => {
    const { result } = renderHook(() => useAppTab('home'))
    expect(result.current).toBe('home')
  })

  it('syncs from astro:page-load event', () => {
    const { result } = renderHook(() => useAppTab('opportunities'))
    window.history.replaceState({}, '', '/requests')
    act(() => {
      document.dispatchEvent(new Event('astro:page-load'))
    })
    expect(result.current).toBe('requests')
  })
})
