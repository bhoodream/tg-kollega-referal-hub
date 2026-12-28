import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./db', () => ({
  query: vi.fn(),
}))

import { query } from './db'
import { countPublishedOpportunitiesByReferrers } from './memberDirectoryOpportunities'

describe('memberDirectoryOpportunities', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns zero counts for empty member ids without querying', async () => {
    const counts = await countPublishedOpportunitiesByReferrers([])

    expect(counts.size).toBe(0)
    expect(query).not.toHaveBeenCalled()
  })

  it('counts published opportunities per referrer', async () => {
    vi.mocked(query).mockResolvedValueOnce([
      { referrer: 2, count: '2' },
      { referrer: 3, count: '1' },
    ])

    const counts = await countPublishedOpportunitiesByReferrers(['2', '3'])

    expect(counts.get('2')).toBe(2)
    expect(counts.get('3')).toBe(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE status = 'published' AND referrer = ANY($1"),
      [[2, 3]],
    )
    expect(query).toHaveBeenCalledWith(expect.stringContaining('GROUP BY referrer'), [[2, 3]])
  })

  it('does not add a key for a referrer outside the member list', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ referrer: 9, count: '4' }])

    const counts = await countPublishedOpportunitiesByReferrers(['2'])

    expect(counts.size).toBe(1)
    expect(counts.has('9')).toBe(false)
  })

  it('initializes zero counts for members without published opportunities', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    const counts = await countPublishedOpportunitiesByReferrers(['2', '3'])

    expect(counts.get('2')).toBe(0)
    expect(counts.get('3')).toBe(0)
  })
})
