import { describe, expect, it } from 'vitest'
import { chunkListItems } from './chunkListItems'

describe('chunkListItems', () => {
  it('returns empty array for empty input', () => {
    expect(chunkListItems([], 3)).toEqual([])
  })

  it('splits items into fixed-size pages', () => {
    expect(chunkListItems([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  it('returns a single page when items fit page size', () => {
    expect(chunkListItems(['a', 'b'], 3)).toEqual([['a', 'b']])
  })
})
