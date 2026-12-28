import { describe, expect, it } from 'vitest'
import { isDevAuthHost } from './isDevAuthHost'

describe('isDevAuthHost', () => {
  it('accepts localhost and loopback', () => {
    expect(isDevAuthHost('localhost')).toBe(true)
    expect(isDevAuthHost('127.0.0.1')).toBe(true)
    expect(isDevAuthHost('::1')).toBe(true)
  })

  it('rejects LAN and public hosts', () => {
    expect(isDevAuthHost('192.168.1.5')).toBe(false)
    expect(isDevAuthHost('example.com')).toBe(false)
  })
})
