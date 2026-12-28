import { describe, expect, it } from 'vitest'
import { parseListPageParams, resolveListPagination } from './listPagination'

describe('parseListPageParams', () => {
  it('defaults page size to 5', () => {
    expect(parseListPageParams(new URLSearchParams())).toEqual({
      page: 1,
      pageSize: 5,
      offset: 0,
    })
  })
})

describe('resolveListPagination', () => {
  it('calculates total pages and multi-page flag', () => {
    expect(resolveListPagination(2, 3, 7)).toEqual({
      page: 2,
      pageSize: 3,
      total: 7,
      totalPages: 3,
      hasMultiplePages: true,
    })
  })

  it('returns single page metadata', () => {
    expect(resolveListPagination(1, 3, 2).hasMultiplePages).toBe(false)
  })
})
