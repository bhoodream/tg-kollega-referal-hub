import { describe, expect, it } from 'vitest'
import { assertTransition, canTransition, getAllowedTransitions, resolveRequestActor } from './referralRequestFsm'
import { PolicyViolationError } from './hubPolicies'

describe('referralRequestFsm', () => {
  it('allows referrer transitions', () => {
    expect(canTransition('new', 'seen', 'referrer')).toBe(true)
    expect(canTransition('seen', 'referred', 'referrer')).toBe(true)
    expect(canTransition('referred', 'completed', 'referrer')).toBe(true)
    expect(canTransition('referred', 'rejected', 'referrer')).toBe(true)
  })

  it('allows candidate to complete referred requests only', () => {
    expect(canTransition('referred', 'completed', 'candidate')).toBe(true)
    expect(canTransition('new', 'seen', 'candidate')).toBe(false)
    expect(canTransition('seen', 'referred', 'candidate')).toBe(false)
  })

  it('allows candidate to withdraw active requests', () => {
    expect(canTransition('new', 'withdrawn', 'candidate')).toBe(true)
    expect(canTransition('seen', 'withdrawn', 'candidate')).toBe(true)
    expect(canTransition('referred', 'withdrawn', 'candidate')).toBe(true)
    expect(canTransition('completed', 'withdrawn', 'candidate')).toBe(false)
  })

  it('blocks terminal transitions', () => {
    expect(canTransition('completed', 'new', 'referrer')).toBe(false)
    expect(canTransition('rejected', 'seen', 'referrer')).toBe(false)
  })

  it('assertTransition throws on invalid move', () => {
    expect(() => assertTransition('new', 'completed', 'referrer')).toThrow(
      PolicyViolationError,
    )
  })

  it('allows no-op transition', () => {
    expect(() => assertTransition('seen', 'seen', 'referrer')).not.toThrow()
  })

  it('returns only valid next statuses for the actor', () => {
    expect(getAllowedTransitions('new', 'referrer')).toEqual(['seen', 'rejected'])
    expect(getAllowedTransitions('referred', 'referrer')).toEqual(['completed', 'rejected'])
    expect(getAllowedTransitions('completed', 'referrer')).toEqual([])
    expect(getAllowedTransitions('new', 'candidate')).toEqual(['withdrawn'])
    expect(getAllowedTransitions('referred', 'candidate')).toEqual(['completed', 'withdrawn'])
  })

  it('resolves actor when member id type differs from relation ids', () => {
    expect(resolveRequestActor(3, '3', '5')).toBe('referrer')
    expect(resolveRequestActor('5', '3', '5')).toBe('candidate')
  })
})
