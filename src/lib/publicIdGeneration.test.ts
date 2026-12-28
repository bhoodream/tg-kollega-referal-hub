import { describe, expect, it } from 'vitest'
import { createPublicId, isUuid, withPublicIdOnCreate } from './publicIdGeneration'

describe('createPublicId', () => {
  it('returns a uuid v4 string', () => {
    const id = createPublicId()
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
  })
})

describe('isUuid', () => {
  it('rejects values that are not uuid text', () => {
    expect(isUuid('2')).toBe(false)
    expect(isUuid('not-a-uuid')).toBe(false)
    expect(isUuid('')).toBe(false)
  })

  it('accepts canonical uuid text', () => {
    expect(isUuid('11111111-1111-4111-8111-111111111111')).toBe(true)
    expect(isUuid('11111111-1111-4111-8111-111111111111'.toUpperCase())).toBe(true)
    expect(isUuid(createPublicId())).toBe(true)
  })
})

describe('withPublicIdOnCreate', () => {
  it('adds public_id to payload', () => {
    const payload = withPublicIdOnCreate({ title: 'Backend' })
    expect(payload.title).toBe('Backend')
    expect(payload.public_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
  })
})
