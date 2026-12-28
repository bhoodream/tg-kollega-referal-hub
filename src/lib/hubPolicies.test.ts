import { describe, expect, it } from 'vitest'
import { assertBelowLimit, assertMaxLength, PolicyViolationError } from './hubPolicies'

describe('hubPolicies', () => {
  it('assertMaxLength trims and returns value', () => {
    expect(assertMaxLength('  hello  ', 10, 'Field')).toBe('hello')
  })

  it('assertMaxLength rejects long values', () => {
    expect(() => assertMaxLength('x'.repeat(11), 10, 'Field')).toThrow(PolicyViolationError)
  })

  it('assertBelowLimit blocks at max', () => {
    expect(() => assertBelowLimit(10, 10, 'limit')).toThrow(PolicyViolationError)
    expect(() => assertBelowLimit(9, 10, 'limit')).not.toThrow()
  })
})
