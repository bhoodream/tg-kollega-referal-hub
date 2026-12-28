import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
}))

import { query } from './db'
import * as supportDonationStore from './supportDonationStore'
import {
  buildStarsDonationInput,
  getHubDonationTotals,
  getMemberDonationTotals,
  listMemberIdsWithDonations,
  recordSupportDonation,
} from './supportDonationStore'

const uniqueViolation = { code: '23505' }

const monthRange = {
  start: '2026-12-01T00:00:00.000Z',
  end: '2026-12-31T23:59:59.999Z',
  label: 'Декабрь 2026',
}

const donationSummarySql =
  'SELECT id, member, channel, amount, currency, external_id, status, date_created FROM tr_support_donations'
const monthDonationSql = `${donationSummarySql} WHERE status = 'succeeded' AND date_created >= $1 AND date_created <= $2`
const memberIdsWithDonationsSql =
  "SELECT DISTINCT member FROM tr_support_donations WHERE status = 'succeeded' AND member = ANY($1::int[])"

/** Rows exactly as node-pg returns them: `id`/`member` int4 → number,
 *  `amount` numeric → string (historic rows keep a foreign channel). */
const donationRows = [
  {
    id: 1,
    member: 7,
    channel: 'legacy-rub',
    amount: '150',
    currency: 'RUB',
    external_id: 'yk-1',
    status: 'succeeded',
  },
  {
    id: 2,
    member: 7,
    channel: 'stars',
    amount: 40,
    currency: 'XTR',
    external_id: 'charge-1',
    status: 'succeeded',
  },
  {
    id: 3,
    member: 8,
    channel: 'stars',
    amount: 10,
    currency: 'XTR',
    external_id: 'charge-2',
    status: 'succeeded',
  },
]

const storeExports = [
  'buildStarsDonationInput',
  'getHubDonationTotals',
  'getMemberDonationTotals',
  'listMemberIdsWithDonations',
  'listSupportDonations',
  'recordSupportDonation',
]

describe('supportDonationStore', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('maps stars payment payload to donation input', () => {
    expect(
      buildStarsDonationInput({
        totalAmount: 50,
        invoicePayload: 'support:member-1:50',
        telegramPaymentChargeId: 'charge-1',
      }),
    ).toEqual({
      memberId: 'member-1',
      channel: 'stars',
      amount: 50,
      currency: 'XTR',
      externalId: 'charge-1',
      isTest: false,
    })
  })

  it('records a stars donation via a parameterized insert', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    const created = await recordSupportDonation({
      memberId: '7',
      channel: 'stars',
      amount: 100,
      currency: 'XTR',
      externalId: 'ext-1',
    })

    expect(created).toBe(true)
    expect(query).toHaveBeenCalledWith(
      "INSERT INTO tr_support_donations (member, channel, amount, currency, external_id, status, is_test) VALUES ($1, $2, $3, $4, $5, 'succeeded', $6)",
      ['7', 'stars', 100, 'XTR', 'ext-1', false],
    )
  })

  it('returns false when postgres reports a unique violation', async () => {
    vi.mocked(query).mockRejectedValueOnce(uniqueViolation)

    const created = await recordSupportDonation({
      memberId: '7',
      channel: 'stars',
      amount: 100,
      currency: 'XTR',
      externalId: 'ext-1',
    })

    expect(created).toBe(false)
  })

  it('rethrows postgres errors other than a unique violation', async () => {
    vi.mocked(query).mockRejectedValueOnce(new Error('connection refused'))

    await expect(
      recordSupportDonation({
        memberId: '7',
        channel: 'stars',
        amount: 100,
        currency: 'XTR',
        externalId: 'ext-1',
      }),
    ).rejects.toThrow('connection refused')
  })

  it('exports the stars donation store surface', () => {
    expect(Object.keys(supportDonationStore).sort()).toEqual(storeExports.sort())
  })

  it('sums historical records with a foreign channel by currency and skips another member', async () => {
    vi.mocked(query).mockResolvedValueOnce(donationRows)

    const totals = await getMemberDonationTotals('7', monthRange)

    expect(totals).toEqual({ rubTotal: 150, starsTotal: 40, periodLabel: monthRange.label })
    expect(query).toHaveBeenCalledWith(monthDonationSql, [monthRange.start, monthRange.end])
  })

  it('sums hub donation totals by currency across members', async () => {
    vi.mocked(query).mockResolvedValueOnce(donationRows)

    const totals = await getHubDonationTotals(monthRange)

    expect(totals).toEqual({ rubTotal: 150, starsTotal: 50, periodLabel: monthRange.label })
    expect(query).toHaveBeenCalledWith(monthDonationSql, [monthRange.start, monthRange.end])
  })

  it('returns an empty set without querying when member ids are empty', async () => {
    vi.mocked(query).mockResolvedValueOnce(donationRows)

    const ids = await listMemberIdsWithDonations([])

    expect(ids).toEqual(new Set())
    expect(query).not.toHaveBeenCalled()
  })

  it('lists member ids from succeeded donations via a DISTINCT member query', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ member: 7 }, { member: 8 }])

    const ids = await listMemberIdsWithDonations(['7', '8', '9'])

    expect(ids).toEqual(new Set(['7', '8']))
    expect(query).toHaveBeenCalledWith(memberIdsWithDonationsSql, [['7', '8', '9']])
  })
})
