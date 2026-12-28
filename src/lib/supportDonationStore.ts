import { isUniqueViolation, query } from './db'
import { resolveDonationMonthRange } from './donationPeriod'
import type { DonationTotals } from './formatDonationTotals'
import { resolveRelationId } from './relationId'

export type SupportDonationChannel = 'stars'
export type SupportDonationCurrency = 'RUB' | 'XTR'
export type SupportDonationStatus = 'succeeded'

export type SupportDonationInput = {
  memberId: string
  channel: SupportDonationChannel
  amount: number
  currency: SupportDonationCurrency
  externalId: string
  isTest?: boolean
}

/** Row of the summary SELECT exactly as node-pg returns it:
 *  `id`/`member` int4 → number, `amount` numeric → string,
 *  `date_created` timestamptz → Date. */
type TrSupportDonation = {
  id: number | string
  member: number | string
  channel: string
  amount: number | string
  currency: SupportDonationCurrency
  external_id: string
  status: SupportDonationStatus
  date_created?: Date | string | null
}

/** Same summary column list Directus served via DONATION_SUMMARY_FIELDS:
 *  `member` stays a flat id. */
const DONATION_SUMMARY_COLUMNS =
  'id, member, channel, amount, currency, external_id, status, date_created'

const INSERT_DONATION_SQL =
  "INSERT INTO tr_support_donations (member, channel, amount, currency, external_id, status, is_test) VALUES ($1, $2, $3, $4, $5, 'succeeded', $6)"

/** Filter variants of listSupportDonations, collected by the calling
 *  functions: succeeded-only, month range. */
type DonationFilter = {
  succeeded?: boolean
  createdBetween?: { start: string; end: string }
}

const buildDonationWhere = (
  filter: DonationFilter,
): { clause: string; params: unknown[] } => {
  const conditions: string[] = []
  const params: unknown[] = []

  if (filter.succeeded) {
    conditions.push("status = 'succeeded'")
  }

  if (filter.createdBetween) {
    params.push(filter.createdBetween.start, filter.createdBetween.end)
    conditions.push(`date_created >= $${params.length - 1} AND date_created <= $${params.length}`)
  }

  return {
    clause: conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '',
    params,
  }
}

const toNumber = (value: number | string): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const sumDonationsByCurrency = (
  donations: TrSupportDonation[],
  currency: SupportDonationCurrency,
): number =>
  donations
    .filter((donation) => donation.currency === currency)
    .reduce((sum, donation) => sum + toNumber(donation.amount), 0)

const buildSucceededFilter = (extra: DonationFilter = {}): DonationFilter => ({
  succeeded: true,
  ...extra,
})

const buildMonthFilter = (range = resolveDonationMonthRange()): DonationFilter =>
  buildSucceededFilter({
    createdBetween: { start: range.start, end: range.end },
  })

export const recordSupportDonation = async (input: SupportDonationInput): Promise<boolean> => {
  try {
    await query(INSERT_DONATION_SQL, [
      input.memberId,
      input.channel,
      input.amount,
      input.currency,
      input.externalId,
      input.isTest ?? false,
    ])
    return true
  } catch (error) {
    // unique external_id (migrations/0007) — идемпотентность платежа
    if (isUniqueViolation(error)) {
      return false
    }
    throw error
  }
}

export const listSupportDonations = async (
  filter: DonationFilter = {},
): Promise<TrSupportDonation[]> => {
  const { clause, params } = buildDonationWhere(filter)
  return query<TrSupportDonation>(
    `SELECT ${DONATION_SUMMARY_COLUMNS} FROM tr_support_donations${clause}`,
    params,
  )
}

export const getMemberDonationTotals = async (
  memberId: string,
  range = resolveDonationMonthRange(),
): Promise<DonationTotals & { periodLabel: string }> => {
  const donations = await listSupportDonations(buildMonthFilter(range)).then((items) =>
    items.filter((donation) => resolveRelationId(donation.member) === memberId),
  )

  return {
    rubTotal: sumDonationsByCurrency(donations, 'RUB'),
    starsTotal: sumDonationsByCurrency(donations, 'XTR'),
    periodLabel: range.label,
  }
}

export const getHubDonationTotals = async (
  range = resolveDonationMonthRange(),
): Promise<DonationTotals & { periodLabel: string }> => {
  const donations = await listSupportDonations(buildMonthFilter(range))

  return {
    rubTotal: sumDonationsByCurrency(donations, 'RUB'),
    starsTotal: sumDonationsByCurrency(donations, 'XTR'),
    periodLabel: range.label,
  }
}

/** Only the member ids themselves — DISTINCT keeps full donation rows
 *  out of memory; `$1::int[]` casts the string-id array to Postgres int[]. */
const MEMBER_IDS_WITH_DONATIONS_SQL =
  "SELECT DISTINCT member FROM tr_support_donations WHERE status = 'succeeded' AND member = ANY($1::int[])"

export const listMemberIdsWithDonations = async (memberIds: string[]): Promise<Set<string>> => {
  if (!memberIds.length) {
    return new Set()
  }

  const rows = await query<{ member: number | string }>(MEMBER_IDS_WITH_DONATIONS_SQL, [
    memberIds,
  ])

  const ids = new Set<string>()
  for (const row of rows) {
    const memberId = resolveRelationId(row.member)
    if (memberId) {
      ids.add(memberId)
    }
  }
  return ids
}

export const buildStarsDonationInput = (payment: {
  totalAmount: number
  invoicePayload: string
  telegramPaymentChargeId: string
}): SupportDonationInput | null => {
  const match = /^support:([^:]+):(\d+)$/.exec(payment.invoicePayload.trim())
  if (!match) {
    return null
  }

  const memberId = match[1]
  const amount = payment.totalAmount > 0 ? payment.totalAmount : Number.parseInt(match[2], 10)
  if (!memberId || !Number.isFinite(amount) || amount <= 0) {
    return null
  }

  return {
    memberId,
    channel: 'stars',
    amount,
    currency: 'XTR',
    externalId:
      payment.telegramPaymentChargeId || `${memberId}:${amount}:${payment.invoicePayload}`,
    isTest: false,
  }
}
