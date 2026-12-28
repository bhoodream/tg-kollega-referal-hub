import { query } from './db'
import { getHubConfig } from './hubConfig'
import { MAX_LIST_FETCH } from './listPagination'
import type { TrMember, TrReferralFeedback, TrReferralRequest } from './types'

const toIso = (value: unknown): string | null =>
  value instanceof Date ? value.toISOString() : ((value as string | null) ?? null)
const toStr = (value: unknown): string | null => (value == null ? null : String(value))
const toNum = (value: unknown): number | null => (value == null ? null : Number(value))

/** Полная строка tr_members под префиксом (замена `author.*`,
 *  `request.candidate.*`, `request.opportunity.referrer.*`). */
const MEMBER_COLUMNS = [
  'id',
  'public_id',
  'telegram_id',
  'telegram_username',
  'display_name',
  'role',
  'role_changed_at',
  'is_active',
  'photo_url',
  'date_created',
  'date_updated',
] as const

const memberSelectColumns = (source: string, prefix: string): string =>
  MEMBER_COLUMNS.map((column) => `${source}.${column} AS ${prefix}${column}`).join(', ')

const readMemberRow = (row: Record<string, unknown>, prefix: string): TrMember =>
  ({
    id: String(row[`${prefix}id`]),
    public_id: toStr(row[`${prefix}public_id`]),
    telegram_id: toNum(row[`${prefix}telegram_id`]),
    telegram_username: (row[`${prefix}telegram_username`] as string | null) ?? null,
    display_name: (row[`${prefix}display_name`] as string | null) ?? '',
    role: row[`${prefix}role`] as TrMember['role'],
    role_changed_at: toIso(row[`${prefix}role_changed_at`]),
    is_active: (row[`${prefix}is_active`] as boolean | null) ?? null,
    photo_url: (row[`${prefix}photo_url`] as string | null) ?? null,
    date_created: toIso(row[`${prefix}date_created`]),
    date_updated: toIso(row[`${prefix}date_updated`]),
  }) as TrMember

/** Словарь как `company.*`: id, name, slug, status, sort. */
const dictionarySelect = (source: string, prefix: string): string =>
  [
    `${source}.id AS ${prefix}id`,
    `${source}.name AS ${prefix}name`,
    `${source}.slug AS ${prefix}slug`,
    `${source}.status AS ${prefix}status`,
    `${source}.sort AS ${prefix}sort`,
  ].join(', ')

const readDictionary = (
  row: Record<string, unknown>,
  prefix: string,
): { id: string; name: string; slug: string | null; status: string | null; sort: number | null } | null => {
  const id = row[`${prefix}id`]
  if (id == null) {
    return null
  }
  return {
    id: String(id),
    name: String(row[`${prefix}name`]),
    slug: (row[`${prefix}slug`] as string | null) ?? null,
    status: (row[`${prefix}status`] as string | null) ?? null,
    sort: toNum(row[`${prefix}sort`]),
  }
}

/** Nested-шейп feedbackFields: author — member-row, request — joined request
 *  (candidate и opportunity.referrer — member-row'и, company — словарь),
 *  чтобы serializeReferralFeedback и readFeedbackSubjectIds работали как сегодня. */
const FEEDBACK_SELECT = [
  'SELECT',
  '  f.id,',
  '  f.public_id,',
  '  f.author_side,',
  '  f.rating,',
  '  f.text,',
  '  f.would_recommend,',
  '  f.date_created,',
  '  f.date_updated,',
  `  ${memberSelectColumns('fbauthor', 'author_')},`,
  '  r.id AS req_id,',
  '  r.public_id AS req_public_id,',
  '  r.profile AS req_profile,',
  '  r.message AS req_message,',
  '  r.status AS req_status,',
  '  r.completed_at AS req_completed_at,',
  '  r.date_created AS req_date_created,',
  '  r.date_updated AS req_date_updated,',
  `  ${memberSelectColumns('rcand', 'req_cand_')},`,
  '  opp.id AS req_opp_id,',
  '  opp.public_id AS req_opp_public_id,',
  '  opp.company AS req_opp_company,',
  '  opp.role AS req_opp_role,',
  '  opp.grade AS req_opp_grade,',
  '  opp.title AS req_opp_title,',
  '  opp.location AS req_opp_location,',
  '  opp.work_format AS req_opp_work_format,',
  '  opp.referral_bonus AS req_opp_referral_bonus,',
  '  opp.interview_notes AS req_opp_interview_notes,',
  '  opp.vacancy_url AS req_opp_vacancy_url,',
  '  opp.status AS req_opp_status,',
  '  opp.date_created AS req_opp_date_created,',
  '  opp.date_updated AS req_opp_date_updated,',
  `  ${dictionarySelect('oc', 'req_opp_company_')},`,
  `  ${memberSelectColumns('oref', 'req_opp_referrer_')}`,
  'FROM tr_referral_feedback f',
  'LEFT JOIN tr_members fbauthor ON fbauthor.id = f.author',
  'LEFT JOIN tr_referral_requests r ON r.id = f.request',
  'LEFT JOIN tr_members rcand ON rcand.id = r.candidate',
  'LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity',
  'LEFT JOIN tr_companies oc ON oc.id = opp.company',
  'LEFT JOIN tr_members oref ON oref.id = opp.referrer',
].join('\n')

/** Минимальный select подсчёта: только id сторон заявки — тот же фильтр
 *  `_or` (candidate/referrer), без развёрнутых member-row'ей. */
const FEEDBACK_COUNT_SELECT = [
  'SELECT',
  '  f.author,',
  '  r.candidate,',
  '  opp.referrer',
  'FROM tr_referral_feedback f',
  'LEFT JOIN tr_referral_requests r ON r.id = f.request',
  'LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity',
].join('\n')

const readFeedbackRequest = (row: Record<string, unknown>): TrReferralRequest =>
  ({
    id: String(row.req_id),
    public_id: String(row.req_public_id),
    opportunity: {
      id: String(row.req_opp_id),
      public_id: String(row.req_opp_public_id),
      referrer: readMemberRow(row, 'req_opp_referrer_'),
      company:
        row.req_opp_company_id != null
          ? readDictionary(row, 'req_opp_company_')
          : toStr(row.req_opp_company),
      role: toStr(row.req_opp_role),
      grade: toStr(row.req_opp_grade),
      title: row.req_opp_title ?? '',
      location: toStr(row.req_opp_location),
      work_format: toStr(row.req_opp_work_format),
      referral_bonus: row.req_opp_referral_bonus ?? null,
      interview_notes: row.req_opp_interview_notes ?? null,
      vacancy_url: row.req_opp_vacancy_url ?? null,
      status: row.req_opp_status,
      date_created: toIso(row.req_opp_date_created),
      date_updated: toIso(row.req_opp_date_updated),
    },
    candidate: readMemberRow(row, 'req_cand_'),
    profile: toStr(row.req_profile),
    message: row.req_message ?? null,
    status: row.req_status,
    completed_at: toIso(row.req_completed_at),
    date_created: toIso(row.req_date_created),
    date_updated: toIso(row.req_date_updated),
  }) as TrReferralRequest

const readFeedbackRow = (row: Record<string, unknown>): TrReferralFeedback =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    request: readFeedbackRequest(row),
    author: readMemberRow(row, 'author_'),
    author_side: row.author_side,
    rating: row.rating,
    text: row.text,
    would_recommend: row.would_recommend,
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
  }) as TrReferralFeedback

export const countFeedbackAboutMembers = async (
  memberIds: string[],
): Promise<Map<string, number>> => {
  const counts = new Map(memberIds.map((memberId) => [memberId, 0]))

  if (memberIds.length === 0 || !getHubConfig().features.feedback) {
    return counts
  }

  const memberIdSet = new Set(memberIds)
  const rows = await query<{
    author: number | null
    candidate: number | null
    referrer: number | null
  }>(
    [
      FEEDBACK_COUNT_SELECT,
      'WHERE r.candidate = ANY($1::int[]) OR opp.referrer = ANY($1::int[])',
    ].join('\n'),
    [memberIds.map(Number)],
  )

  for (const row of rows) {
    const authorId = row.author == null ? null : String(row.author)
    const candidateId = row.candidate == null ? null : String(row.candidate)
    const referrerId = row.referrer == null ? null : String(row.referrer)
    for (const subjectId of [candidateId, referrerId]) {
      if (!subjectId || !memberIdSet.has(subjectId) || authorId === subjectId) {
        continue
      }
      counts.set(subjectId, (counts.get(subjectId) ?? 0) + 1)
    }
  }

  return counts
}

export const listFeedbackAboutMember = async (
  memberInternalId: string,
): Promise<TrReferralFeedback[]> => {
  if (!getHubConfig().features.feedback) {
    return []
  }

  const rows = await query<Record<string, unknown>>(
    [
      FEEDBACK_SELECT,
      `WHERE (r.candidate = $1::int OR opp.referrer = $1::int) AND f.author <> $1::int ORDER BY f.date_created DESC LIMIT ${MAX_LIST_FETCH}`,
    ].join('\n'),
    [Number(memberInternalId)],
  )
  return rows.map(readFeedbackRow)
}
