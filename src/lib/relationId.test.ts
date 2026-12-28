import { describe, expect, it } from 'vitest'
import {
  hasRelationId,
  relationIdSet,
  resolveRelationId,
  sameRelationId,
} from './relationId'

describe('relationId', () => {
  it('resolves integer relation ids from Directus', () => {
    expect(resolveRelationId(12)).toBe('12')
    expect(resolveRelationId({ id: 12 })).toBe('12')
    expect(resolveRelationId('12')).toBe('12')
  })

  it('compares relation ids regardless of Directus value type', () => {
    expect(sameRelationId(12, '12')).toBe(true)
    expect(sameRelationId({ id: 12 }, 12)).toBe(true)
    expect(sameRelationId('12', '13')).toBe(false)
  })

  it('builds relation id sets with normalized values', () => {
    const ids = relationIdSet([7, '7', { id: 8 }, null])

    expect(ids).toEqual(new Set(['7', '8']))
    expect(hasRelationId([7, 8], '8')).toBe(true)
    expect(hasRelationId([7], 8)).toBe(false)
  })
})
