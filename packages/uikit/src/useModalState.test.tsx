import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useBooleanModalState, useNullableModalState } from './useModalState'

describe('useBooleanModalState', () => {
  it('opens, closes and toggles', () => {
    const { result } = renderHook(() => useBooleanModalState())

    expect(result.current.isOpen).toBe(false)

    act(() => result.current.open())
    expect(result.current.isOpen).toBe(true)

    act(() => result.current.toggle())
    expect(result.current.isOpen).toBe(false)

    act(() => result.current.setIsOpen(true))
    expect(result.current.isOpen).toBe(true)

    act(() => result.current.close())
    expect(result.current.isOpen).toBe(false)
  })
})

describe('useNullableModalState', () => {
  it('is open only while a value is set', () => {
    const { result } = renderHook(() => useNullableModalState<string>())

    expect(result.current.isOpen).toBe(false)

    act(() => result.current.setValue('session-1'))
    expect(result.current.value).toBe('session-1')
    expect(result.current.isOpen).toBe(true)

    act(() => result.current.clear())
    expect(result.current.value).toBeNull()
    expect(result.current.isOpen).toBe(false)
  })
})
