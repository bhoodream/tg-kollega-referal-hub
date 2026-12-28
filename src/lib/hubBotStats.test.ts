import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
}))
import { query } from './db'
import { loadHubBotStats, loadMemberBotStats } from './hubBotStats'

describe('loadHubBotStats', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('runs four COUNT queries with the hub-level WHERE clauses', async () => {
    vi.mocked(query).mockImplementation(async (sql) => {
      if (sql.includes('FROM tr_members')) {
        return [{ count: 7 }]
      }
      if (sql.includes('FROM tr_opportunities')) {
        return [{ count: 3 }]
      }
      if (sql.includes('FROM tr_referral_requests')) {
        return [{ count: 5 }]
      }
      return [{ count: 9 }]
    })

    await expect(loadHubBotStats()).resolves.toEqual({
      members: 7,
      publishedOpportunities: 3,
      openRequests: 5,
      activeProfiles: 9,
    })

    const texts = vi.mocked(query).mock.calls.map(([sql]) => sql)
    expect(texts).toHaveLength(4)
    expect(
      texts.some((sql) => sql.includes('FROM tr_members') && sql.includes('is_active = true')),
    ).toBe(true)
    expect(
      texts.some(
        (sql) => sql.includes('FROM tr_opportunities') && sql.includes("'published'"),
      ),
    ).toBe(true)
    expect(
      texts.some(
        (sql) =>
          sql.includes('FROM tr_referral_requests') && sql.includes("'new', 'seen'"),
      ),
    ).toBe(true)
    expect(
      texts.some(
        (sql) =>
          sql.includes('FROM tr_profiles') &&
          sql.includes("'active', 'passive', 'hiring'"),
      ),
    ).toBe(true)
  })
})

describe('loadMemberBotStats', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns null when no member matches the telegram id', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(loadMemberBotStats(900_000_001)).resolves.toBeNull()
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      'SELECT id, display_name FROM tr_members WHERE telegram_id = $1 LIMIT 1',
      [900000001],
    )
  })

  it('groups outgoing and incoming requests by status and sums new and seen', async () => {
    vi.mocked(query).mockImplementation(async (sql) => {
      if (sql.includes('FROM tr_members')) {
        return [{ id: 42, display_name: 'Иван' }]
      }
      if (sql.includes('WHERE candidate = $1')) {
        return [
          { status: 'new', count: 2 },
          { status: 'declined', count: 1 },
        ]
      }
      if (sql.includes('JOIN tr_opportunities')) {
        return [
          { status: 'new', count: 3 },
          { status: 'seen', count: 4 },
          { status: null, count: 1 },
        ]
      }
      return [{ count: 2 }]
    })

    await expect(loadMemberBotStats(900_000_001)).resolves.toEqual({
      displayName: 'Иван',
      outgoingByStatus: { new: 2, declined: 1 },
      incomingByStatus: { new: 3, seen: 4, unknown: 1 },
      publishedOpportunities: 2,
      incomingNewOrSeen: 7,
    })

    const texts = vi.mocked(query).mock.calls.map(([sql]) => sql)
    const outgoingSql = texts.find((sql) => sql.includes('WHERE candidate = $1'))
    const incomingSql = texts.find((sql) => sql.includes('JOIN tr_opportunities'))
    expect(outgoingSql).toContain('GROUP BY status')
    expect(incomingSql).toContain('GROUP BY')
    expect(incomingSql).toContain('o.referrer')
  })
})
