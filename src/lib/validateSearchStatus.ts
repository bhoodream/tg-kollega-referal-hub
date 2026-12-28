import { PolicyViolationError } from './hubPolicies'
import type { SearchStatus } from './types'

const SEARCH_STATUSES: readonly SearchStatus[] = ['active', 'passive', 'hired', 'hiring']

export const SEARCH_STATUS_ERROR =
  'searchStatus must be one of: active, passive, hired, hiring'

export const isSearchStatus = (value: unknown): value is SearchStatus =>
  typeof value === 'string' && (SEARCH_STATUSES as readonly string[]).includes(value)

export const validateSearchStatus = (value: unknown): SearchStatus => {
  if (!isSearchStatus(value)) {
    throw new PolicyViolationError(SEARCH_STATUS_ERROR)
  }
  return value
}
