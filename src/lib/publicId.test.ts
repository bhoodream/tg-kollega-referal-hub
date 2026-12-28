import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./db', () => ({
  query: vi.fn(),
}))

import { query } from './db'
import {
  isPublicIdCollection,
  resolveInternalId,
  resolveInternalIdOrThrow,
  type PublicIdCollection,
} from './publicId'

describe('isPublicIdCollection', () => {
  it('recognizes tr_* collections with public_id', () => {
    expect(isPublicIdCollection('tr_members')).toBe(true)
    expect(isPublicIdCollection('tr_opportunities')).toBe(true)
    expect(isPublicIdCollection('tr_companies')).toBe(false)
  })
})

describe('resolveInternalId', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns internal id by public_id lookup', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ id: 42 }])

    await expect(resolveInternalId('tr_opportunities', 'pub-uuid')).resolves.toBe('42')
    expect(query).toHaveBeenCalledWith(
      'SELECT id FROM tr_opportunities WHERE public_id = $1 LIMIT 1',
      ['pub-uuid'],
    )
  })

  it('returns null when not found', async () => {
    vi.mocked(query).mockResolvedValueOnce([])
    await expect(resolveInternalId('tr_members', 'missing')).resolves.toBeNull()
  })

  it('throws without querying for a collection outside PUBLIC_ID_COLLECTIONS', async () => {
    await expect(
      resolveInternalId('tr_companies' as PublicIdCollection, 'pub-uuid'),
    ).rejects.toThrow('Unknown collection: tr_companies')
    expect(query).not.toHaveBeenCalled()
  })
})

describe('resolveInternalIdOrThrow', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('throws when not found', async () => {
    vi.mocked(query).mockResolvedValueOnce([])
    await expect(resolveInternalIdOrThrow('tr_referral_requests', 'missing')).rejects.toThrow(
      'Not found',
    )
  })
})
