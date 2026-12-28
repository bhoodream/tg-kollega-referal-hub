import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type { Transaction } from './db'
import type { TrMember, TrOpportunity } from './types'

const { hubConfigMock } = vi.hoisted(() => ({
  hubConfigMock: {
    features: { announcements: true },
    telegram: { chatId: -100300, miniappUrl: 'https://t.me/bot/app' },
    policies: {
      content: {
        title: 120,
        referralBonus: 200,
        interviewNotes: 5000,
        url: 2048,
        skills: 15,
      },
    },
  },
}))

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
  transaction: vi.fn(),
}))

vi.mock('./quotaService', () => ({
  assertDuplicateOpportunity: vi.fn(),
  assertOpportunityQuotas: vi.fn(),
}))

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => hubConfigMock),
}))

vi.mock('./telegramBotApi', () => ({
  sendTelegramMessage: vi.fn(),
}))

import { query, transaction } from './db'
import { assertDuplicateOpportunity, assertOpportunityQuotas } from './quotaService'
import {
  createOpportunity,
  deleteOpportunity,
  getOpportunity,
  listOpportunities,
  updateOpportunity,
} from './opportunityService'
import { PolicyViolationError } from './hubPolicies'
import { getHubConfig } from './hubConfig'
import { sendTelegramMessage } from './telegramBotApi'
import { MAX_LIST_FETCH } from './listPagination'
import { EMPTY_MATCHED_FIELDS } from './opportunityMatch'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const referrer: TrMember = {
  id: '1',
  public_id: 'member-pub-1',
  telegram_id: 100,
  display_name: 'Referrer',
  role: 'referrer',
  is_active: true,
}

const otherReferrer: TrMember = {
  id: '2',
  public_id: 'member-pub-2',
  telegram_id: 200,
  display_name: 'Other',
  role: 'referrer',
  is_active: true,
}

const candidate: TrMember = {
  id: '3',
  public_id: 'member-pub-3',
  telegram_id: 300,
  display_name: 'Candidate',
  role: 'candidate',
  is_active: true,
}

/** Row exactly as node-pg returns it for the joined opportunity SELECT. */
const joinedRow = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 10,
  public_id: 'opp-pub-10',
  title: 'Backend',
  status: 'published',
  referral_bonus: null,
  interview_notes: '',
  vacancy_url: null,
  date_created: '2024-01-01T00:00:00.000Z',
  date_updated: '2024-01-01T00:00:00.000Z',
  company_dict_id: 1,
  company_dict_name: 'Acme',
  company_dict_slug: 'acme',
  company_dict_status: 'published',
  company_dict_sort: 0,
  role_dict_id: null,
  role_dict_name: null,
  role_dict_slug: null,
  role_dict_status: null,
  role_dict_sort: null,
  grade_dict_id: null,
  grade_dict_name: null,
  grade_dict_slug: null,
  grade_dict_status: null,
  grade_dict_sort: null,
  location_dict_id: null,
  location_dict_name: null,
  location_dict_slug: null,
  location_dict_status: null,
  location_dict_sort: null,
  work_format_dict_id: null,
  work_format_dict_name: null,
  work_format_dict_slug: null,
  work_format_dict_status: null,
  work_format_dict_sort: null,
  referrer_ref_id: 1,
  referrer_public_id: 'member-pub-1',
  referrer_display_name: 'Referrer',
  referrer_telegram_username: 'ref',
  referrer_role: 'referrer',
  referrer_is_active: true,
  skills: [],
  ...overrides,
})

const normalizedReferrer = {
  id: '1',
  public_id: 'member-pub-1',
  display_name: 'Referrer',
  telegram_username: 'ref',
  role: 'referrer',
  is_active: true,
}

const expectedJoined = {
  id: '10',
  public_id: 'opp-pub-10',
  title: 'Backend',
  status: 'published',
  referral_bonus: null,
  interview_notes: '',
  vacancy_url: null,
  date_created: '2024-01-01T00:00:00.000Z',
  date_updated: '2024-01-01T00:00:00.000Z',
  company: { id: '1', name: 'Acme', slug: 'acme', status: 'published', sort: 0 },
  role: null,
  grade: null,
  location: null,
  work_format: null,
  // ровно поля referrer из opportunityFields (6 полей field-list), не вся строка tr_members
  referrer: normalizedReferrer,
  skills: [],
}

/** Transaction double: runs work with a recording tx.query, returns queued rows. */
const primeTransaction = (queuedRows: Array<Record<string, unknown>[]> = []): Mock => {
  const txQuery = vi.fn(async () => queuedRows.shift() ?? [])
  const tx = { query: txQuery } as unknown as Transaction
  vi.mocked(transaction).mockImplementationOnce(async (work) => work(tx))
  return txQuery
}

describe('listOpportunities', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns a paginated result from SQL when the match profile is absent', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([{ count: '15' }])

    const result = await listOpportunities({ page: 2, pageSize: 10 })

    expect(result).toEqual({
      items: [
        expect.objectContaining({
          id: '10',
          matchScore: 0,
          matchedFields: EMPTY_MATCHED_FIELDS,
          matchedSkillIds: [],
        }),
      ],
      page: 2,
      pageSize: 10,
      total: 15,
    })

    const [mainSql, mainParams] = vi.mocked(query).mock.calls[0]
    expect(mainSql).toContain('FROM tr_opportunities o')
    expect(mainSql).toContain('LIMIT $1 OFFSET $2')
    expect(mainParams).toEqual([10, 10])

    const [countSql, countParams] = vi.mocked(query).mock.calls[1]
    expect(countSql).toContain('SELECT COUNT(*) AS count')
    expect(countSql).not.toContain('LIMIT')
    expect(countParams).toEqual([])
  })

  it('slices matched opportunities after in-memory sort without SQL pagination', async () => {
    vi.mocked(query).mockResolvedValueOnce([
      joinedRow({ id: 1, date_created: '2024-01-01T00:00:00.000Z' }),
      joinedRow({ id: 2, date_created: '2024-01-02T00:00:00.000Z' }),
      joinedRow({ id: 3, date_created: '2024-01-03T00:00:00.000Z' }),
    ])

    const result = await listOpportunities({
      matchProfile: {
        headline: 'Backend',
        roleId: '1',
        gradeId: null,
        locationId: null,
        workFormatId: null,
        skillIds: [],
      },
      page: 2,
      pageSize: 1,
    })

    expect(result.total).toBe(3)
    expect(result.items).toHaveLength(1)
    expect(result.page).toBe(2)

    const [sql, params] = vi.mocked(query).mock.calls[0]
    expect(sql).toContain('LIMIT $1')
    expect(sql).not.toContain('OFFSET')
    expect(params).toEqual([MAX_LIST_FETCH])
    expect(query).toHaveBeenCalledTimes(1)
  })

  it('binds referrer and status filters into the SQL parameters', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: '0' }])

    await listOpportunities({ referrerId: '7', status: 'draft' })

    const [mainSql, mainParams] = vi.mocked(query).mock.calls[0]
    expect(mainSql).toContain('o.referrer = $1')
    expect(mainSql).toContain('o.status = $2')
    expect(mainSql).toContain('ORDER BY o.date_created DESC, o.id DESC')
    expect(mainParams).toEqual([7, 'draft', 10, 0])
    expect(vi.mocked(query).mock.calls[1][1]).toEqual([7, 'draft'])
  })

  it('binds the exclude filter into the SQL parameters', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: '0' }])

    await listOpportunities({ excludeReferrerId: '3' })

    const [mainSql, mainParams] = vi.mocked(query).mock.calls[0]
    expect(mainSql).toContain('o.referrer <> $1')
    expect(mainParams).toEqual([3, 10, 0])
  })

  it('defaults the status filter to published when the referrer is not set', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: '0' }])

    await listOpportunities()

    const [mainSql] = vi.mocked(query).mock.calls[0]
    expect(mainSql).toContain("o.status = 'published'")
    expect(mainSql).not.toContain('WHERE o.referrer')
  })

  it('does not constrain status when listing a referrer without a status filter', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: '0' }])

    await listOpportunities({ referrerId: '7' })

    const [mainSql] = vi.mocked(query).mock.calls[0]
    expect(mainSql).toContain('o.referrer = $1')
    expect(mainSql).not.toContain('o.status =')
  })
})

describe('getOpportunity', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('reads the joined opportunity by the internal id', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])

    await expect(getOpportunity('opp-pub-10')).resolves.toEqual(expectedJoined)

    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('WHERE o.id = $1'),
      [10],
    )
  })

  it('throws Not found when the public id is unknown', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(getOpportunity('missing')).rejects.toThrow('Not found')
    expect(query).toHaveBeenCalledTimes(1)
  })
})

describe('createOpportunity', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(transaction).mockReset()
    hubConfigMock.features.announcements = false
  })

  const createInput = (overrides: Record<string, unknown> = {}): Parameters<
    typeof createOpportunity
  >[1] => ({
    companyId: '1',
    title: 'Backend',
    ...overrides,
  })

  it('takes the per-referrer advisory publish lock as the first statement', async () => {
    const txQuery = primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValueOnce([joinedRow()])

    await createOpportunity(referrer, createInput())

    expect(txQuery.mock.calls[0][0]).toBe(
      "SELECT pg_advisory_xact_lock(hashtext('hub-opportunity-publish'), $1)",
    )
    expect(txQuery.mock.calls[0][1]).toEqual([1])
  })

  it('inserts the row and the skill junction in one transaction', async () => {
    const txQuery = primeTransaction([
      [],
      [{ id: 10 }],
      [],
      [],
    ])
    vi.mocked(query).mockResolvedValueOnce([joinedRow()])

    const result = await createOpportunity(
      referrer,
      createInput({ skillIds: ['5', '7'] }),
    )

    expect(result).toEqual(expectedJoined)
    expect(transaction).toHaveBeenCalledTimes(1)
    expect(txQuery).toHaveBeenCalledTimes(4)

    const [insertSql, insertParams] = txQuery.mock.calls[1]
    expect(insertSql).toContain('INSERT INTO tr_opportunities')
    expect(insertSql).toContain('VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)')
    expect(insertParams).toEqual([
      expect.stringMatching(UUID_PATTERN),
      1,
      1,
      null,
      null,
      null,
      null,
      'Backend',
      null,
      '',
      null,
      'published',
    ])

    expect(txQuery.mock.calls[2][0]).toContain(
      'INSERT INTO tr_opportunities_tr_skills',
    )
    expect(txQuery.mock.calls[2][1]).toEqual([10, 5])
    expect(txQuery.mock.calls[3][1]).toEqual([10, 7])

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('WHERE o.id = $1'),
      [10],
    )
  })

  it('skips junction inserts when no skills are given', async () => {
    const txQuery = primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValueOnce([joinedRow()])

    await createOpportunity(referrer, createInput())

    expect(txQuery).toHaveBeenCalledTimes(2)
    expect(txQuery.mock.calls[1][0]).toContain('INSERT INTO tr_opportunities')
    expect(txQuery.mock.calls[1][0]).not.toContain('tr_opportunities_tr_skills')
    expect(
      txQuery.mock.calls.every(([sql]) => !String(sql).includes('tr_opportunities_tr_skills')),
    ).toBe(true)
  })

  it('trims interview notes and stores an empty string when absent', async () => {
    const txQuery = primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValue([joinedRow()])

    await createOpportunity(referrer, createInput({ interviewNotes: '  x ' }))
    expect(txQuery.mock.calls[1][1][9]).toBe('x')

    const secondTxQuery = primeTransaction([[], [{ id: 10 }]])
    await createOpportunity(referrer, createInput())
    expect(secondTxQuery.mock.calls[1][1][9]).toBe('')
  })

  it('checks quotas and duplicates inside the transaction before the insert', async () => {
    const txQuery = primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValueOnce([joinedRow()])

    await createOpportunity(referrer, createInput())

    expect(vi.mocked(assertOpportunityQuotas)).toHaveBeenCalledWith(
      referrer,
      expect.objectContaining({ query: expect.any(Function) }),
    )
    expect(vi.mocked(assertDuplicateOpportunity)).toHaveBeenCalledWith(
      '1',
      '1',
      undefined,
      undefined,
      expect.anything(),
    )
    // порядок: advisory lock → quota → duplicate → INSERT
    expect(vi.mocked(transaction).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(assertOpportunityQuotas).mock.invocationCallOrder[0],
    )
    expect(vi.mocked(assertOpportunityQuotas).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(assertDuplicateOpportunity).mock.invocationCallOrder[0],
    )
    expect(vi.mocked(assertOpportunityQuotas).mock.invocationCallOrder[0]).toBeLessThan(
      txQuery.mock.invocationCallOrder[1],
    )
    expect(txQuery.mock.calls[1][0]).toContain('INSERT INTO tr_opportunities')
  })

  it('rolls back without writing when the quota check fails inside the transaction', async () => {
    vi.mocked(sendTelegramMessage).mockClear()
    vi.mocked(assertOpportunityQuotas).mockRejectedValueOnce(
      new PolicyViolationError('You can have at most 10 published opportunities'),
    )
    const executedSql: string[] = []
    const txQuery = vi.fn(async (text: string) => {
      executedSql.push(text)
      return [] as Record<string, unknown>[]
    })
    vi.mocked(transaction).mockImplementationOnce(async (work) => {
      try {
        return await work({ query: txQuery } as unknown as Transaction)
      } catch (error) {
        executedSql.push('ROLLBACK')
        throw error
      }
    })
    vi.mocked(query).mockResolvedValueOnce([joinedRow()])

    await expect(createOpportunity(referrer, createInput())).rejects.toThrow(
      PolicyViolationError,
    )

    expect(executedSql).toHaveLength(2) // advisory lock, затем ROLLBACK
    expect(executedSql[0]).toContain('pg_advisory_xact_lock')
    expect(executedSql[1]).toBe('ROLLBACK')
    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('does not check quotas for a draft create', async () => {
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValueOnce([joinedRow({ status: 'draft' })])

    await createOpportunity(referrer, createInput({ status: 'draft' }))

    expect(assertOpportunityQuotas).not.toHaveBeenCalled()
    expect(assertDuplicateOpportunity).not.toHaveBeenCalled()
  })
})

describe('updateOpportunity', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(transaction).mockReset()
    hubConfigMock.features.announcements = false
  })

  it('takes the per-referrer advisory publish lock as the first statement', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([joinedRow()])
    const txQuery = primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { title: 'Updated' })

    expect(txQuery.mock.calls[0][0]).toBe(
      "SELECT pg_advisory_xact_lock(hashtext('hub-opportunity-publish'), $1)",
    )
    expect(txQuery.mock.calls[0][1]).toEqual([1])
  })

  it('locks the opportunity row FOR UPDATE before any junction write', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([joinedRow()])
    const txQuery = primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { skillIds: ['5', '9'] })

    expect(txQuery.mock.calls[1][0]).toBe(
      'SELECT id FROM tr_opportunities WHERE id = $1 FOR UPDATE',
    )
    expect(txQuery.mock.calls[1][1]).toEqual([10])
    // skills-only PATCH: DELETE + INSERT идут после локов
    expect(txQuery.mock.calls[3][0]).toContain(
      'DELETE FROM tr_opportunities_tr_skills',
    )
    expect(txQuery.mock.calls[4][1]).toEqual([10, 5])
    expect(txQuery.mock.calls[5][1]).toEqual([10, 9])
  })

  it('allows the owner to publish a draft even when the joined referrer id is numeric', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(vi.mocked(assertOpportunityQuotas)).toHaveBeenCalledWith(referrer, expect.anything())
    expect(transaction).toHaveBeenCalledTimes(1)
  })

  it('rolls back without writing when the quota check fails inside the transaction', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
    vi.mocked(sendTelegramMessage).mockClear()
    vi.mocked(assertOpportunityQuotas).mockRejectedValueOnce(
      new PolicyViolationError('You can have at most 10 published opportunities'),
    )
    const executedSql: string[] = []
    const txQuery = vi.fn(async (text: string) => {
      executedSql.push(text)
      return [] as Record<string, unknown>[]
    })
    vi.mocked(transaction).mockImplementationOnce(async (work) => {
      try {
        return await work({ query: txQuery } as unknown as Transaction)
      } catch (error) {
        executedSql.push('ROLLBACK')
        throw error
      }
    })

    await expect(updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })).rejects.toThrow(
      PolicyViolationError,
    )

    expect(executedSql[0]).toContain('pg_advisory_xact_lock')
    expect(executedSql[1]).toContain('FOR UPDATE')
    expect(executedSql[2]).toContain('FROM tr_opportunities o') // locked re-read
    expect(executedSql[3]).toBe('ROLLBACK')
    expect(executedSql.every((sql) => !sql.includes('UPDATE tr_opportunities SET'))).toBe(true)
    expect(query).toHaveBeenCalledTimes(2) // no post-commit read
    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('orders the publish transaction: lock, row lock, quota checks, then writes', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
    const txQuery = primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(txQuery.mock.calls[0][0]).toContain('pg_advisory_xact_lock')
    expect(txQuery.mock.calls[1][0]).toContain('FOR UPDATE')
    expect(txQuery.mock.calls[2][0]).toContain('FROM tr_opportunities o')
    // quota и duplicate — под замками, до записи
    expect(txQuery.mock.invocationCallOrder[1]).toBeLessThan(
      vi.mocked(assertOpportunityQuotas).mock.invocationCallOrder[0],
    )
    expect(vi.mocked(assertOpportunityQuotas).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(assertDuplicateOpportunity).mock.invocationCallOrder[0],
    )
    expect(vi.mocked(assertOpportunityQuotas).mock.invocationCallOrder[0]).toBeLessThan(
      txQuery.mock.invocationCallOrder[3],
    )
    expect(txQuery.mock.calls[3][0]).toContain('UPDATE tr_opportunities SET status = $1')
  })

  it('patches only the fields present in the input', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([joinedRow({ title: 'Updated' })])
    const txQuery = primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { title: 'Updated' })

    expect(txQuery).toHaveBeenCalledTimes(4)
    const [updateSql, updateParams] = txQuery.mock.calls[3]
    expect(updateSql).toContain('UPDATE tr_opportunities SET title = $1')
    expect(updateSql).toContain('WHERE id = $2')
    expect(updateParams).toEqual(['Updated', 10])
    expect(updateSql).not.toContain('company')
    expect(updateSql).not.toContain('status')
  })

  it('replaces skills with junction delete and inserts in the same transaction', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([joinedRow()])
    const txQuery = primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { skillIds: ['5', '9'] })

    expect(transaction).toHaveBeenCalledTimes(1)
    expect(txQuery).toHaveBeenCalledTimes(6)
    expect(txQuery.mock.calls[3][0]).toContain(
      'DELETE FROM tr_opportunities_tr_skills WHERE tr_opportunities_id = $1',
    )
    expect(txQuery.mock.calls[3][1]).toEqual([10])
    expect(txQuery.mock.calls[4][1]).toEqual([10, 5])
    expect(txQuery.mock.calls[5][1]).toEqual([10, 9])
  })

  it('rolls back the publish path when a junction insert fails and does not announce', async () => {
    hubConfigMock.features.announcements = true
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
    vi.mocked(sendTelegramMessage).mockClear()
    const executedSql: string[] = []
    const txQuery = vi.fn(async (text: string) => {
      executedSql.push(text)
      if (text.includes('INSERT INTO tr_opportunities_tr_skills')) {
        throw new Error('junction down')
      }
      return [] as Record<string, unknown>[]
    })
    vi.mocked(transaction).mockImplementationOnce(async (work) => {
      try {
        return await work({ query: txQuery } as unknown as Transaction)
      } catch (error) {
        executedSql.push('ROLLBACK')
        throw error
      }
    })

    await expect(
      updateOpportunity(referrer, 'opp-pub-10', {
        title: 'Renamed',
        status: 'published',
        skillIds: ['5'],
      }),
    ).rejects.toThrow('junction down')

    expect(executedSql[0]).toContain("pg_advisory_xact_lock(hashtext('hub-opportunity-publish')")
    expect(executedSql[1]).toContain('FOR UPDATE')
    expect(executedSql[2]).toContain('FROM tr_opportunities o') // locked re-read
    expect(executedSql[3]).toContain('UPDATE tr_opportunities SET')
    expect(executedSql[4]).toContain('DELETE FROM tr_opportunities_tr_skills')
    expect(executedSql[5]).toContain('INSERT INTO tr_opportunities_tr_skills')
    expect(executedSql[6]).toBe('ROLLBACK')
    expect(query).toHaveBeenCalledTimes(2) // no post-commit read after the failed tx
    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('rejects non-owners', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])

    await expect(
      updateOpportunity(otherReferrer, 'opp-pub-10', { title: 'Hacked' }),
    ).rejects.toThrow('Forbidden')
    expect(transaction).not.toHaveBeenCalled()
  })
})

describe('deleteOpportunity', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(transaction).mockReset()
  })

  it('deletes an opportunity owned by the referrer', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    await deleteOpportunity(referrer, 'opp-pub-10')

    expect(query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('FROM tr_referral_requests WHERE opportunity = $1'),
      [10],
    )
    expect(query).toHaveBeenNthCalledWith(
      4,
      'DELETE FROM tr_opportunities WHERE id = $1',
      [10],
    )
  })

  it('rejects candidates', async () => {
    await expect(deleteOpportunity(candidate, 'opp-pub-10')).rejects.toThrow(
      'Only referrers can delete opportunities',
    )
    expect(query).not.toHaveBeenCalled()
  })

  it('rejects non-owners', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])

    await expect(deleteOpportunity(otherReferrer, 'opp-pub-10')).rejects.toThrow('Forbidden')
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM tr_opportunities'),
      expect.anything(),
    )
  })

  it('rejects deletion when referral requests exist', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([{ linked: 1 }])

    const error = await deleteOpportunity(referrer, 'opp-pub-10').catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(PolicyViolationError)
    expect((error as Error).message).toBe(
      'Cannot delete opportunity with referral requests',
    )
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM tr_opportunities'),
      expect.anything(),
    )
  })

  it('maps a foreign key violation into the same policy error (23503 race)', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce({ code: '23503' })

    const error = await deleteOpportunity(referrer, 'opp-pub-10').catch(
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(PolicyViolationError)
    expect((error as Error).message).toBe(
      'Cannot delete opportunity with referral requests',
    )
  })
})

const createInput = (overrides: Record<string, unknown> = {}): Parameters<
  typeof createOpportunity
>[1] => ({
  companyId: '1',
  title: 'Backend',
  ...overrides,
})

describe('opportunity publish announcements', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(transaction).mockReset()
    vi.mocked(sendTelegramMessage).mockReset()
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)
    vi.mocked(assertOpportunityQuotas).mockReset()
    hubConfigMock.features.announcements = true
  })

  it('announces a create with an explicit published status', async () => {
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query)
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([])

    await createOpportunity(referrer, createInput({ status: 'published' }))

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: -100300,
      text: [
        'В хабе новая возможность',
        'Возможность: Backend',
        'Реферер: Referrer',
        '',
        'Открыть: https://t.me/bot/app',
      ].join('\n'),
    })
  })

  it('announces a create that defaults to published', async () => {
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query)
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([])

    await createOpportunity(referrer, createInput())

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
  })

  it('announces draft to published', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
      .mockResolvedValueOnce([])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        chatId: -100300,
        text: expect.stringContaining('Возможность: Backend'),
      }),
    )
    expect(sendTelegramMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Возможность: Возможность'),
      }),
    )
  })

  it('announces the composite archived to draft to published path', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'archived' })])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
      .mockResolvedValueOnce([])
    primeTransaction([])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'draft' })
    expect(sendTelegramMessage).not.toHaveBeenCalled()

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Возможность: Backend'),
      }),
    )
    expect(sendTelegramMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Возможность: Возможность'),
      }),
    )
  })

  it('stays silent on archived to published republish', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'archived' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('tr_profiles'),
      expect.anything(),
    )
  })

  it('stays silent when creating a draft', async () => {
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValueOnce([joinedRow({ status: 'draft' })])

    await createOpportunity(referrer, createInput({ status: 'draft' }))

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('stays silent when archiving a published opportunity', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([joinedRow({ status: 'archived' })])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'archived' })

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('stays silent when only the content changes', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'draft', title: 'Updated' })])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { title: 'Updated' })

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('stays silent on a repeated publish', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([joinedRow()])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('posts the new title when the same PATCH changes it', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published', title: 'Senior Node' })])
      .mockResolvedValueOnce([])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published', title: 'Senior Node' })

    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Возможность: Senior Node'),
      }),
    )
  })

  it('hides an anonymous referrer behind the anonymous label', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
      .mockResolvedValueOnce([{ is_anonymous: true }])
    primeTransaction([])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Реферер: Участник (анонимно)'),
      }),
    )
  })

  it('skips the announce and the profile request when the flag is off', async () => {
    hubConfigMock.features.announcements = false
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query).mockResolvedValueOnce([joinedRow()])

    await createOpportunity(referrer, createInput())

    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('tr_profiles'),
      expect.anything(),
    )
  })

  it('does not announce when the locked status is already published', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
      .mockResolvedValueOnce([joinedRow({ status: 'published' })])
    primeTransaction([[], [], [joinedRow({ status: 'published' })]])

    await updateOpportunity(referrer, 'opp-pub-10', { status: 'published' })

    // гонка: карточку уже опубликовал другой запрос — анонса нет
    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('tr_profiles'),
      expect.anything(),
    )
  })

  it('does not announce when the create transaction fails', async () => {
    vi.mocked(transaction).mockRejectedValueOnce(new Error('db down'))

    await expect(createOpportunity(referrer, createInput())).rejects.toThrow('db down')

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('does not announce when the update transaction fails', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([{ id: 10 }])
      .mockResolvedValueOnce([joinedRow({ status: 'draft' })])
    vi.mocked(transaction).mockRejectedValueOnce(new Error('db down'))

    await expect(
      updateOpportunity(referrer, 'opp-pub-10', { status: 'published' }),
    ).rejects.toThrow('db down')

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('keeps the operation result when the profile request throws', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query)
      .mockResolvedValueOnce([joinedRow()])
      .mockRejectedValueOnce(new Error('profiles down'))

    const result = await createOpportunity(referrer, createInput())

    expect(result).toEqual(expectedJoined)
    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[hub-announce]'),
      expect.anything(),
    )
    errorSpy.mockRestore()
  })

  it('uses the plain display name when the profile was not found', async () => {
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query)
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([])

    await createOpportunity(referrer, createInput())

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining(
        'SELECT is_anonymous FROM tr_profiles WHERE member = $1',
      ),
      [1],
    )
    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('Реферер: Referrer'),
      }),
    )
  })

  it('keeps the operation result when the send throws', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(sendTelegramMessage).mockRejectedValueOnce(new Error('telegram down'))
    primeTransaction([[], [{ id: 10 }]])
    vi.mocked(query)
      .mockResolvedValueOnce([joinedRow()])
      .mockResolvedValueOnce([])

    const result = await createOpportunity(referrer, createInput())

    expect(result).toEqual(expectedJoined)
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[hub-announce]'),
      expect.anything(),
    )
    errorSpy.mockRestore()
  })
})
