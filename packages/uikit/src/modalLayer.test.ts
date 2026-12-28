import { describe, expect, it } from 'vitest'
import { MODAL_Z_POPOVER, MODAL_Z_TOAST, modalContentZClass, modalOverlayZClass } from './modalLayer'

describe('modal layers', () => {
  it('keeps a toast above a popover, and a popover above every dialog', () => {
    expect(MODAL_Z_TOAST).toBeGreaterThan(MODAL_Z_POPOVER)
    expect(MODAL_Z_POPOVER).toBeGreaterThan(121)
    expect(modalContentZClass('fullscreen')).toBe('z-[121]')
    expect(modalOverlayZClass('fullscreen')).toBe('z-[120]')
    expect(modalContentZClass('base')).toBe('z-[101]')
  })
})
