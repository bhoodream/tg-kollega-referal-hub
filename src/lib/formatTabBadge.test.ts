import { describe, expect, it } from 'vitest'
import { formatTabBadgeCount } from './formatTabBadge'

describe('formatTabBadgeCount', () => {
  it('returns null for zero or negative counts', () => {
    expect(formatTabBadgeCount(0)).toBeNull()
    expect(formatTabBadgeCount(-1)).toBeNull()
  })

  it('returns string count for positive values', () => {
    expect(formatTabBadgeCount(5)).toBe('5')
  })

  it('caps display at 99+', () => {
    expect(formatTabBadgeCount(100)).toBe('99+')
    expect(formatTabBadgeCount(999)).toBe('99+')
  })
})
