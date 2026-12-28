import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useAppPerspective } from './useAppPerspective'

describe('useAppPerspective', () => {
  afterEach(() => {
    window.sessionStorage.clear()
  })

  it('persists perspective in sessionStorage', () => {
    const { result } = renderHook(() => useAppPerspective())

    act(() => {
      result.current[1]('referrer')
    })

    expect(result.current[0]).toBe('referrer')
    expect(window.sessionStorage.getItem('tr-perspective')).toBe('referrer')
  })
})
