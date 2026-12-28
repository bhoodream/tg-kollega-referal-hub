import { describe, expect, it } from 'vitest'
import { PolicyViolationError } from './hubPolicies'
import { SEARCH_STATUS_ERROR, validateSearchStatus } from './validateSearchStatus'

describe('validateSearchStatus', () => {
  it.each(['active', 'passive', 'hired', 'hiring'] as const)(
    'accepts %s',
    (searchStatus) => {
      expect(validateSearchStatus(searchStatus)).toBe(searchStatus)
    },
  )

  it.each(['nope', '', null, undefined, 'ACTIVE', 1, true])(
    'rejects %j',
    (searchStatus) => {
      expect(() => validateSearchStatus(searchStatus)).toThrow(PolicyViolationError)
      expect(() => validateSearchStatus(searchStatus)).toThrow(SEARCH_STATUS_ERROR)
    },
  )
})
