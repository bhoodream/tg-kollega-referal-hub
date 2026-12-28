import { describe, expect, it } from 'vitest'
import { mergeKnownDictionaryItems } from './mergeKnownDictionaryItems'

describe('mergeKnownDictionaryItems', () => {
  it('returns the same reference when items are empty', () => {
    const prev = { '1': { id: '1', name: 'Alpha' } }
    expect(mergeKnownDictionaryItems(prev, [])).toBe(prev)
  })

  it('returns the same reference when all items are already known', () => {
    const prev = { '1': { id: '1', name: 'Alpha' } }
    expect(mergeKnownDictionaryItems(prev, [{ id: '1', name: 'Alpha' }])).toBe(prev)
  })

  it('merges new items and updated names', () => {
    const prev = { '1': { id: '1', name: 'Alpha' } }
    const next = mergeKnownDictionaryItems(prev, [
      { id: '1', name: 'Alpha Updated' },
      { id: '2', name: 'Beta' },
    ])

    expect(next).not.toBe(prev)
    expect(next).toEqual({
      '1': { id: '1', name: 'Alpha Updated' },
      '2': { id: '2', name: 'Beta' },
    })
  })
})
