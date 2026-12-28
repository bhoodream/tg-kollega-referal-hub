import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useAppStack } from './useAppStack'

describe('useAppStack', () => {
  it('pushes, pops, and resets entries', () => {
    const { result } = renderHook(() => useAppStack())

    act(() => {
      result.current.push({ id: 'profile' })
    })
    expect(result.current.isEmpty).toBe(false)
    expect(result.current.top).toEqual({ id: 'profile' })

    act(() => {
      result.current.push({ id: 'opportunity', opportunityId: '1' })
    })
    expect(result.current.entries).toHaveLength(2)

    act(() => {
      result.current.pop()
    })
    expect(result.current.top).toEqual({ id: 'profile' })

    act(() => {
      result.current.reset()
    })
    expect(result.current.isEmpty).toBe(true)
  })
})
