import { INACTIVE_REFERRAL_REQUEST_STATUSES } from './constants'
import { query } from './db'
import { getHubConfig } from './hubConfig'
import { assertBelowLimit, PolicyViolationError } from './hubPolicies'
import type { TrMember } from './types'

const dayAgoIso = (): string => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

const dedupSinceIso = (days: number): string =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

/** node-pg возвращает COUNT(*) (bigint) строкой — приводим к числу на месте вызова. */
type CountRow = { count: string | number }

/** Исполнитель запросов счётчиков: модульный pool.query по умолчанию или
 *  транзакционный executor (tx) вызывающего сервиса — аддитивно, вызовы без
 *  executor работают как раньше. */
type DbExecutor = {
  query(text: string, params?: unknown[]): Promise<unknown[]>
}

const defaultExecutor: DbExecutor = {
  query: (text, params) => query(text, params),
}

const toCount = (rows: CountRow[]): number => Number(rows[0]?.count ?? 0)

export const countPublishedOpportunities = async (
  referrerId: string,
  executor: DbExecutor = defaultExecutor,
): Promise<number> => {
  const rows = (await executor.query(
    "SELECT COUNT(*) AS count FROM tr_opportunities WHERE referrer = $1 AND status = 'published'",
    [referrerId],
  )) as CountRow[]
  return toCount(rows)
}

export const countOpportunitiesCreatedToday = async (
  referrerId: string,
  executor: DbExecutor = defaultExecutor,
): Promise<number> => {
  const rows = (await executor.query(
    'SELECT COUNT(*) AS count FROM tr_opportunities WHERE referrer = $1 AND date_created >= $2',
    [referrerId, dayAgoIso()],
  )) as CountRow[]
  return toCount(rows)
}

export const assertOpportunityQuotas = async (
  member: TrMember,
  executor: DbExecutor = defaultExecutor,
): Promise<void> => {
  const { quotas } = getHubConfig().policies

  const [published, createdToday] = await Promise.all([
    countPublishedOpportunities(member.id, executor),
    countOpportunitiesCreatedToday(member.id, executor),
  ])

  assertBelowLimit(
    published,
    quotas.maxPublishedOpportunities,
    `You can have at most ${quotas.maxPublishedOpportunities} published opportunities`,
  )
  assertBelowLimit(
    createdToday,
    quotas.maxOpportunitiesPerDay,
    `You can create at most ${quotas.maxOpportunitiesPerDay} opportunities per day`,
  )
}

export const assertDuplicateOpportunity = async (
  referrerId: string,
  companyId: string,
  roleId: string | null | undefined,
  gradeId: string | null | undefined,
  executor: DbExecutor = defaultExecutor,
): Promise<void> => {
  const { opportunityDedupDays } = getHubConfig().policies.quotas

  const conditions = [
    'referrer = $1',
    'company = $2',
    "status = 'published'",
    'date_created >= $3',
  ]
  const params: unknown[] = [referrerId, companyId, dedupSinceIso(opportunityDedupDays)]

  if (roleId) {
    params.push(roleId)
    conditions.push(`role = $${params.length}`)
  } else {
    conditions.push('role IS NULL')
  }

  if (gradeId) {
    params.push(gradeId)
    conditions.push(`grade = $${params.length}`)
  } else {
    conditions.push('grade IS NULL')
  }

  const rows = (await executor.query(
    `SELECT id FROM tr_opportunities WHERE ${conditions.join(' AND ')} LIMIT 1`,
    params,
  )) as { id: string }[]

  if (rows[0]) {
    throw new PolicyViolationError(
      `You already published a similar opportunity within the last ${opportunityDedupDays} days`,
    )
  }
}

export const countReferralRequestsToday = async (
  candidateId: string,
  executor: DbExecutor = defaultExecutor,
): Promise<number> => {
  const rows = (await executor.query(
    'SELECT COUNT(*) AS count FROM tr_referral_requests WHERE candidate = $1 AND date_created >= $2',
    [candidateId, dayAgoIso()],
  )) as CountRow[]
  return toCount(rows)
}

export const countActiveReferralRequests = async (
  candidateId: string,
  executor: DbExecutor = defaultExecutor,
): Promise<number> => {
  const rows = (await executor.query(
    'SELECT COUNT(*) AS count FROM tr_referral_requests WHERE candidate = $1 AND NOT (status = ANY($2))',
    [candidateId, [...INACTIVE_REFERRAL_REQUEST_STATUSES]],
  )) as CountRow[]
  return toCount(rows)
}

export const assertReferralRequestQuotas = async (
  member: TrMember,
  executor: DbExecutor = defaultExecutor,
): Promise<void> => {
  const { quotas } = getHubConfig().policies

  const [today, active] = await Promise.all([
    countReferralRequestsToday(member.id, executor),
    countActiveReferralRequests(member.id, executor),
  ])

  assertBelowLimit(
    today,
    quotas.maxReferralRequestsPerDay,
    `You can send at most ${quotas.maxReferralRequestsPerDay} referral requests per day`,
  )
  assertBelowLimit(
    active,
    quotas.maxActiveReferralRequests,
    `You can have at most ${quotas.maxActiveReferralRequests} active referral requests`,
  )
}

export const countDictionaryCreatesToday = async (
  executor: DbExecutor = defaultExecutor,
): Promise<number> => {
  const since = dayAgoIso()
  const [companies, skills] = await Promise.all([
    executor.query('SELECT COUNT(*) AS count FROM tr_companies WHERE date_created >= $1', [
      since,
    ]),
    executor.query('SELECT COUNT(*) AS count FROM tr_skills WHERE date_created >= $1', [since]),
  ])
  return toCount(companies as CountRow[]) + toCount(skills as CountRow[])
}

export const assertDictionaryCreateQuota = async (): Promise<void> => {
  const { maxDictionaryCreatesPerDay } = getHubConfig().policies.quotas
  const count = await countDictionaryCreatesToday()
  assertBelowLimit(
    count,
    maxDictionaryCreatesPerDay,
    `Dictionary creation limit reached (${maxDictionaryCreatesPerDay} per day)`,
  )
}
