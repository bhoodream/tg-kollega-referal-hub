import { describe, expect, it } from 'vitest'
import { safeJsonParse } from './safeJsonParse'

describe('safeJsonParse', () => {
  it('parses valid JSON', () => {
    expect(safeJsonParse('{"a":1}', {})).toEqual({ a: 1 })
  })

  it('returns fallback for invalid JSON', () => {
    expect(safeJsonParse('{bad', [])).toEqual([])
  })

  it('returns fallback for null input', () => {
    expect(safeJsonParse(null, { ok: false })).toEqual({ ok: false })
  })
})
