import { beforeEach, describe, expect, it, vi } from 'vitest'

const { hubConfigMock } = vi.hoisted(() => ({
  hubConfigMock: {
    policies: {
      quotas: {
        maxPublishedOpportunities: 3,
        maxOpportunitiesPerDay: 2,
        maxReferralRequestsPerDay: 5,
        maxActiveReferralRequests: 4,
        maxDictionaryCreatesPerDay: 6,
        opportunityDedupDays: 7,
      },
    },
  },
}))

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => hubConfigMock),
}))

vi.mock('./db', () => ({
  query: vi.fn(),
}))

import { query } from './db'
import { PolicyViolationError } from './hubPolicies'
import {
  assertDictionaryCreateQuota,
  assertDuplicateOpportunity,
  assertOpportunityQuotas,
  assertReferralRequestQuotas,
  countActiveReferralRequests,
  countDictionaryCreatesToday,
  countOpportunitiesCreatedToday,
  countPublishedOpportunities,
  countReferralRequestsToday,
} from './quotaService'
import type { TrMember } from './types'

const member: TrMember = {
  id: 'member-1',
  telegram_id: 900000001,
  display_name: 'Демо Тестов',
  role: 'referrer',
}

const countRows = (count: number) => [{ count: String(count) }]
const DAY_MS = 24 * 60 * 60 * 1000

const expectDayAgoParam = (value: unknown): void => {
  expect(typeof value).toBe('string')
  const parsed = Date.parse(value as string)
  expect(Number.isNaN(parsed)).toBe(false)
  expect(Math.abs(parsed - (Date.now() - DAY_MS))).toBeLessThan(5000)
}

/** Полное побайтовое сравнение message отклонённого PolicyViolationError
 *  (toThrow со строкой матчит подстроку — этого мало для контракта apiErrorMessages). */
const expectPolicyViolation = async (
  promise: Promise<unknown>,
  message: string,
): Promise<void> => {
  let caught: unknown
  try {
    await promise
  } catch (error) {
    caught = error
  }
  expect(caught).toBeInstanceOf(PolicyViolationError)
  expect((caught as PolicyViolationError).message).toBe(message)
}

beforeEach(() => {
  vi.mocked(query).mockReset()
})

describe('countPublishedOpportunities', () => {
  it('counts published opportunities of the referrer via SELECT COUNT(*)', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(12))

    await expect(countPublishedOpportunities(member.id)).resolves.toBe(12)

    expect(query).toHaveBeenCalledWith(
      "SELECT COUNT(*) AS count FROM tr_opportunities WHERE referrer = $1 AND status = 'published'",
      ['member-1'],
    )
  })
})

describe('countOpportunitiesCreatedToday', () => {
  it('counts opportunities created in the last 24 hours', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(2))

    await expect(countOpportunitiesCreatedToday(member.id)).resolves.toBe(2)

    expect(query).toHaveBeenCalledWith(
      'SELECT COUNT(*) AS count FROM tr_opportunities WHERE referrer = $1 AND date_created >= $2',
      ['member-1', expect.any(String)],
    )
    const [, params] = vi.mocked(query).mock.calls[0]
    expectDayAgoParam((params as unknown[])[1])
  })
})

describe('countReferralRequestsToday', () => {
  it('counts referral requests created in the last 24 hours', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(1))

    await expect(countReferralRequestsToday(member.id)).resolves.toBe(1)

    expect(query).toHaveBeenCalledWith(
      'SELECT COUNT(*) AS count FROM tr_referral_requests WHERE candidate = $1 AND date_created >= $2',
      ['member-1', expect.any(String)],
    )
    const [, params] = vi.mocked(query).mock.calls[0]
    expectDayAgoParam((params as unknown[])[1])
  })
})

describe('countActiveReferralRequests', () => {
  it('counts referral requests excluding inactive statuses', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(4))

    await expect(countActiveReferralRequests(member.id)).resolves.toBe(4)

    expect(query).toHaveBeenCalledWith(
      'SELECT COUNT(*) AS count FROM tr_referral_requests WHERE candidate = $1 AND NOT (status = ANY($2))',
      ['member-1', ['rejected', 'completed', 'withdrawn']],
    )
  })
})

describe('assertOpportunityQuotas', () => {
  it('throws when published opportunities reached the limit', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(3)).mockResolvedValueOnce(countRows(0))

    await expectPolicyViolation(
      assertOpportunityQuotas(member),
      'You can have at most 3 published opportunities',
    )
  })

  it('throws when daily created opportunities reached the limit', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(1)).mockResolvedValueOnce(countRows(2))

    await expectPolicyViolation(
      assertOpportunityQuotas(member),
      'You can create at most 2 opportunities per day',
    )
  })

  it('passes when both counts are below the limits', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(2)).mockResolvedValueOnce(countRows(1))

    await expect(assertOpportunityQuotas(member)).resolves.toBeUndefined()
  })
})

describe('assertReferralRequestQuotas', () => {
  it('throws when daily referral requests reached the limit', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(5)).mockResolvedValueOnce(countRows(0))

    await expectPolicyViolation(
      assertReferralRequestQuotas(member),
      'You can send at most 5 referral requests per day',
    )
  })

  it('throws when active referral requests reached the limit', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(1)).mockResolvedValueOnce(countRows(4))

    await expectPolicyViolation(
      assertReferralRequestQuotas(member),
      'You can have at most 4 active referral requests',
    )
  })

  it('passes when both counts are below the limits', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(4)).mockResolvedValueOnce(countRows(3))

    await expect(assertReferralRequestQuotas(member)).resolves.toBeUndefined()
  })
})

describe('assertDuplicateOpportunity', () => {
  it('throws the exact message when a duplicate exists', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ id: 'opp-9' }])

    await expectPolicyViolation(
      assertDuplicateOpportunity('member-1', 'company-1', 'role-1', 'grade-1'),
      'You already published a similar opportunity within the last 7 days',
    )
  })

  it('passes when no duplicate exists', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(
      assertDuplicateOpportunity('member-1', 'company-1', 'role-1', 'grade-1'),
    ).resolves.toBeUndefined()
  })

  it('matches NULL role and grade in the query when they are not provided', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(
      assertDuplicateOpportunity('member-1', 'company-1', null, undefined),
    ).resolves.toBeUndefined()

    const [sql, params] = vi.mocked(query).mock.calls[0]
    expect(sql).toBe(
      "SELECT id FROM tr_opportunities WHERE referrer = $1 AND company = $2 AND status = 'published' AND date_created >= $3 AND role IS NULL AND grade IS NULL LIMIT 1",
    )
    expect(params).toHaveLength(3)
  })

  it('binds supplied role to $4 and keeps grade NULL', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(
      assertDuplicateOpportunity('member-1', 'company-1', 'role-1', null),
    ).resolves.toBeUndefined()

    const [sql, params] = vi.mocked(query).mock.calls[0]
    expect(sql).toBe(
      "SELECT id FROM tr_opportunities WHERE referrer = $1 AND company = $2 AND status = 'published' AND date_created >= $3 AND role = $4 AND grade IS NULL LIMIT 1",
    )
    expect(params).toEqual(['member-1', 'company-1', expect.any(String), 'role-1'])
  })

  it('binds supplied grade to $4 and keeps role NULL', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(
      assertDuplicateOpportunity('member-1', 'company-1', undefined, 'grade-1'),
    ).resolves.toBeUndefined()

    const [sql, params] = vi.mocked(query).mock.calls[0]
    expect(sql).toBe(
      "SELECT id FROM tr_opportunities WHERE referrer = $1 AND company = $2 AND status = 'published' AND date_created >= $3 AND role IS NULL AND grade = $4 LIMIT 1",
    )
    expect(params).toEqual(['member-1', 'company-1', expect.any(String), 'grade-1'])
  })

  it('filters by provided role and grade', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(
      assertDuplicateOpportunity('member-1', 'company-1', 'role-1', 'grade-1'),
    ).resolves.toBeUndefined()

    const [sql, params] = vi.mocked(query).mock.calls[0]
    expect(sql).toBe(
      "SELECT id FROM tr_opportunities WHERE referrer = $1 AND company = $2 AND status = 'published' AND date_created >= $3 AND role = $4 AND grade = $5 LIMIT 1",
    )
    expect(params).toEqual(['member-1', 'company-1', expect.any(String), 'role-1', 'grade-1'])
    const sinceIso = (params as unknown[])[2] as string
    const sinceDays = (Date.now() - Date.parse(sinceIso)) / DAY_MS
    expect(sinceDays).toBeGreaterThan(6.99)
    expect(sinceDays).toBeLessThan(7.01)
  })
})

describe('countDictionaryCreatesToday', () => {
  it('sums company and skill counts', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(2)).mockResolvedValueOnce(countRows(3))

    await expect(countDictionaryCreatesToday()).resolves.toBe(5)

    expect(query).toHaveBeenCalledTimes(2)
    const [firstSql, firstParams] = vi.mocked(query).mock.calls[0]
    const [secondSql, secondParams] = vi.mocked(query).mock.calls[1]
    expect(firstSql).toBe('SELECT COUNT(*) AS count FROM tr_companies WHERE date_created >= $1')
    expect(secondSql).toBe('SELECT COUNT(*) AS count FROM tr_skills WHERE date_created >= $1')
    expect(firstParams).toEqual([expect.any(String)])
    expect(secondParams).toEqual([expect.any(String)])
    expect((firstParams as unknown[])[0]).toBe((secondParams as unknown[])[0])
    expectDayAgoParam((firstParams as unknown[])[0])
  })
})

describe('assertDictionaryCreateQuota', () => {
  it('throws when the combined count reached the limit', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(3)).mockResolvedValueOnce(countRows(3))

    await expectPolicyViolation(
      assertDictionaryCreateQuota(),
      'Dictionary creation limit reached (6 per day)',
    )
  })

  it('passes below the limit', async () => {
    vi.mocked(query).mockResolvedValueOnce(countRows(1)).mockResolvedValueOnce(countRows(2))

    await expect(assertDictionaryCreateQuota()).resolves.toBeUndefined()
  })
})
