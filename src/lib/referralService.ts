import { type DbRow, isUniqueViolation, query } from './db'
import { announceReferralCompleted } from './communityAnnounce'
import { redactAnonymousRequest } from './anonymousProfile'
import { getHubConfig } from './hubConfig'
import { validateFeedbackText, validateRequestMessage } from './inputValidation'
import { PolicyViolationError } from './hubPolicies'
import { assertReferralRequestQuotas } from './quotaService'
import { filterEligibleFeedbackRequests } from './feedbackMeta'
import {
  assertTransition,
  resolveRequestActor,
} from './referralRequestFsm'
import type {
  FeedbackSide,
  ReferralRequestStatus,
  TrMember,
  TrReferralFeedback,
  TrReferralRequest,
} from './types'
import { FEEDBACK_ELIGIBLE_STATUSES, INACTIVE_REFERRAL_REQUEST_STATUSES } from './constants'
import { resolveRelationId, sameRelationId } from './relationId'
import { resolveInternalIdOrThrow, withPublicIdOnCreate } from './publicId'
import { getOpportunity } from './opportunityService'
import { getProfileForMember } from './profileService'
import { type PaginatedResult, toPaginatedResult, MAX_LIST_FETCH } from './listPagination'
import {
  notifyCandidateAboutReferralStatus,
  notifyReferralRequestCompleted,
  notifyReferrerAboutReferralRequest,
} from './referralRequestNotify'

const toIso = (value: unknown): string | null =>
  value instanceof Date ? value.toISOString() : ((value as string | null) ?? null)

const toStr = (value: unknown): string | null => (value == null ? null : String(value))

const toNum = (value: unknown): number | null => (value == null ? null : Number(value))

// --- Joined-SELECT конструкторы («Прямые замены»: dot-path → LEFT JOIN с алиасами) ---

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

/** Полная строка tr_members под префиксом (замена `member.*`). */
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

/** Словарь как `dict.*` в Task 5: id, name, slug, status, sort. */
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

/** Словарь профиля как в Task 3: только {id, name}. */
const readNamedDictionary = (
  row: Record<string, unknown>,
  prefix: string,
): { id: string; name: string } | null => {
  const id = row[`${prefix}id`]
  if (id == null) {
    return null
  }
  return { id: String(id), name: String(row[`${prefix}name`]) }
}

/** m2m-скиллы junction'ом: `[{ tr_skills_id: { id, name } }]`, пусто → []. */
const skillsLateral = (junctionTable: string, ownerIdColumn: string, ownerRef: string, alias: string): string => `
  LEFT JOIN LATERAL (
    SELECT json_agg(
      json_build_object('tr_skills_id', json_build_object('id', s.id, 'name', s.name))
    ) AS skills
    FROM ${junctionTable} jts
    JOIN tr_skills s ON s.id = jts.tr_skills_id
    WHERE jts.${ownerIdColumn} = ${ownerRef}
  ) ${alias} ON TRUE`

const readSkills = (value: unknown): { tr_skills_id: { id: string; name: string } }[] => {
  if (!Array.isArray(value)) {
    return []
  }
  return value.map((entry) => {
    const related =
      (entry as { tr_skills_id?: { id: unknown; name: unknown } | null } | null)?.tr_skills_id ??
      null
    if (!related) {
      return entry as { tr_skills_id: { id: string; name: string } }
    }
    return {
      tr_skills_id: {
        id: String(related.id),
        name: String(related.name ?? related.id),
      },
    }
  })
}

// --- requestFields → joined-SELECT (заявка + карточка возможности + кандидат + профиль) ---

const REQUEST_LIST_SELECT = `
  SELECT
    r.id,
    r.public_id,
    r.message,
    r.status,
    r.completed_at,
    r.date_created,
    r.date_created::text AS date_created_text,
    r.date_updated,
    opp.id AS opp_id,
    opp.public_id AS opp_public_id,
    opp.title AS opp_title,
    opp.status AS opp_status,
    opp.referral_bonus AS opp_referral_bonus,
    opp.interview_notes AS opp_interview_notes,
    opp.vacancy_url AS opp_vacancy_url,
    opp.date_created AS opp_date_created,
    opp.date_updated AS opp_date_updated,
    ${dictionarySelect('oc', 'opp_company_')},
    ${dictionarySelect('orl', 'opp_role_')},
    ${dictionarySelect('ogr', 'opp_grade_')},
    ${dictionarySelect('olo', 'opp_location_')},
    ${dictionarySelect('owf', 'opp_work_format_')},
    ${memberSelectColumns('oref', 'opp_referrer_')},
    COALESCE(opp_skills.skills, '[]'::json) AS opp_skills,
    ${memberSelectColumns('cand', 'cand_')},
    prof.id AS prof_id,
    prof.headline AS prof_headline,
    prof.experience_years AS prof_experience_years,
    prof.cv_url AS prof_cv_url,
    prof.profile_url AS prof_profile_url,
    prof.is_anonymous AS prof_is_anonymous,
    prof.search_status AS prof_search_status,
    pc.id AS prof_company_id,
    pc.name AS prof_company_name,
    prl.id AS prof_role_id,
    prl.name AS prof_role_name,
    pgr.id AS prof_grade_id,
    pgr.name AS prof_grade_name,
    plo.id AS prof_location_id,
    plo.name AS prof_location_name,
    pwf.id AS prof_work_format_id,
    pwf.name AS prof_work_format_name,
    COALESCE(prof_skills.skills, '[]'::json) AS prof_skills,
    ${memberSelectColumns('pmem', 'prof_member_')}
  FROM tr_referral_requests r
  LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity
  LEFT JOIN tr_companies oc ON oc.id = opp.company
  LEFT JOIN tr_roles orl ON orl.id = opp.role
  LEFT JOIN tr_grades ogr ON ogr.id = opp.grade
  LEFT JOIN tr_locations olo ON olo.id = opp.location
  LEFT JOIN tr_work_formats owf ON owf.id = opp.work_format
  LEFT JOIN tr_members oref ON oref.id = opp.referrer${skillsLateral('tr_opportunities_tr_skills', 'tr_opportunities_id', 'opp.id', 'opp_skills')}
  LEFT JOIN tr_members cand ON cand.id = r.candidate
  LEFT JOIN tr_profiles prof ON prof.id = r.profile
  LEFT JOIN tr_companies pc ON pc.id = prof.company
  LEFT JOIN tr_roles prl ON prl.id = prof.role
  LEFT JOIN tr_grades pgr ON pgr.id = prof.grade
  LEFT JOIN tr_locations plo ON plo.id = prof.location
  LEFT JOIN tr_work_formats pwf ON pwf.id = prof.work_format
  LEFT JOIN tr_members pmem ON pmem.id = prof.member${skillsLateral('tr_profiles_tr_skills', 'tr_profiles_id', 'prof.id', 'prof_skills')}
`

const normalizeRequestRow = (row: Record<string, unknown>): TrReferralRequest =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    message: row.message ?? null,
    status: row.status,
    completed_at: toIso(row.completed_at),
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
    opportunity: {
      id: String(row.opp_id),
      public_id: String(row.opp_public_id),
      title: row.opp_title ?? '',
      status: row.opp_status,
      referral_bonus: row.opp_referral_bonus ?? null,
      interview_notes: row.opp_interview_notes ?? null,
      vacancy_url: row.opp_vacancy_url ?? null,
      date_created: toIso(row.opp_date_created),
      date_updated: toIso(row.opp_date_updated),
      company: readDictionary(row, 'opp_company_'),
      role: readDictionary(row, 'opp_role_'),
      grade: readDictionary(row, 'opp_grade_'),
      location: readDictionary(row, 'opp_location_'),
      work_format: readDictionary(row, 'opp_work_format_'),
      referrer: readMemberRow(row, 'opp_referrer_'),
      skills: readSkills(row.opp_skills),
    },
    candidate: readMemberRow(row, 'cand_'),
    profile: {
      id: String(row.prof_id),
      member: readMemberRow(row, 'prof_member_'),
      headline: row.prof_headline ?? '',
      company: readNamedDictionary(row, 'prof_company_'),
      role: readNamedDictionary(row, 'prof_role_'),
      grade: readNamedDictionary(row, 'prof_grade_'),
      location: readNamedDictionary(row, 'prof_location_'),
      work_format: readNamedDictionary(row, 'prof_work_format_'),
      skills: readSkills(row.prof_skills),
      experience_years: row.prof_experience_years ?? null,
      cv_url: row.prof_cv_url ?? null,
      profile_url: row.prof_profile_url ?? null,
      is_anonymous: row.prof_is_anonymous ?? false,
      search_status: row.prof_search_status ?? null,
    },
  }) as TrReferralRequest

/** Плоская строка tr_referral_requests (INSERT/UPDATE RETURNING). */
const normalizeFlatRequestRow = (row: Record<string, unknown>): TrReferralRequest =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    opportunity: toStr(row.opportunity),
    candidate: toStr(row.candidate),
    profile: toStr(row.profile),
    message: row.message ?? null,
    status: row.status,
    completed_at: toIso(row.completed_at),
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
  }) as TrReferralRequest

const REQUEST_FLAT_RETURNING = `id, public_id, opportunity, candidate, profile, message, status, completed_at, date_created, date_updated`

export const listAllReferralRequests = async (
  member: TrMember,
): Promise<{ incoming: TrReferralRequest[]; outgoing: TrReferralRequest[] }> => {
  const outgoingRows = await query<DbRow>(
    `${REQUEST_LIST_SELECT} WHERE r.candidate = $1::int ORDER BY r.date_created DESC, r.id DESC LIMIT $2`,
    [member.id, MAX_LIST_FETCH],
  )

  const incomingRows =
    member.role === 'candidate'
      ? []
      : await query<DbRow>(
          `${REQUEST_LIST_SELECT} WHERE opp.referrer = $1::int ORDER BY r.date_created DESC, r.id DESC LIMIT $2`,
          [member.id, MAX_LIST_FETCH],
        )

  return {
    outgoing: outgoingRows.map((row) => normalizeRequestRow(row)),
    incoming: (incomingRows as DbRow[])
      .map((row) => normalizeRequestRow(row))
      .map((request) => redactAnonymousRequest(request)),
  }
}

export const listReferralRequests = async (
  member: TrMember,
  options?: {
    outgoingPage?: number
    outgoingPageSize?: number
    incomingPage?: number
    incomingPageSize?: number
  },
): Promise<{
  outgoing: PaginatedResult<TrReferralRequest>
  incoming: PaginatedResult<TrReferralRequest>
}> => {
  const outgoingPage = options?.outgoingPage ?? 1
  const outgoingPageSize = options?.outgoingPageSize ?? 10
  const incomingPage = options?.incomingPage ?? 1
  const incomingPageSize = options?.incomingPageSize ?? 10

  const [outgoingRows, outgoingCountRows] = await Promise.all([
    query<DbRow>(
      `${REQUEST_LIST_SELECT} WHERE r.candidate = $1::int ORDER BY r.date_created DESC, r.id DESC LIMIT $2 OFFSET $3`,
      [member.id, outgoingPageSize, (outgoingPage - 1) * outgoingPageSize],
    ),
    query<{ count: string | number }>(
      'SELECT COUNT(*) AS count FROM tr_referral_requests WHERE candidate = $1::int',
      [member.id],
    ),
  ])

  const [incomingRows, incomingCountRows] =
    member.role === 'candidate'
      ? [[], [{ count: 0 }]]
      : await Promise.all([
          query<DbRow>(
            `${REQUEST_LIST_SELECT} WHERE opp.referrer = $1::int ORDER BY r.date_created DESC, r.id DESC LIMIT $2 OFFSET $3`,
            [member.id, incomingPageSize, (incomingPage - 1) * incomingPageSize],
          ),
          query<{ count: string | number }>(
            'SELECT COUNT(*) AS count FROM tr_referral_requests r LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity WHERE opp.referrer = $1::int',
            [member.id],
          ),
        ])

  return {
    outgoing: toPaginatedResult(
      outgoingRows.map((row) => normalizeRequestRow(row)),
      Number(outgoingCountRows[0]?.count ?? 0),
      outgoingPage,
      outgoingPageSize,
    ),
    incoming: toPaginatedResult(
      (incomingRows as DbRow[])
        .map((row) => normalizeRequestRow(row))
        .map((request) => redactAnonymousRequest(request)),
      Number((incomingCountRows as { count: string | number }[])[0]?.count ?? 0),
      incomingPage,
      incomingPageSize,
    ),
  }
}

export const listLatestRequestStatusByOpportunityForCandidate = async (
  candidateId: string,
): Promise<Record<string, ReferralRequestStatus>> => {
  const rows = await query<{ status: ReferralRequestStatus; opportunity_public_id: string | null }>(
    `SELECT r.status, opp.public_id AS opportunity_public_id
     FROM tr_referral_requests r
     LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity
     WHERE r.candidate = $1::int
     ORDER BY r.date_created DESC, r.id DESC
     LIMIT 100`,
    [candidateId],
  )

  const statuses: Record<string, ReferralRequestStatus> = {}
  for (const row of rows) {
    const opportunityPublicId = toStr(row.opportunity_public_id)
    if (!opportunityPublicId || opportunityPublicId in statuses) {
      continue
    }
    statuses[opportunityPublicId] = row.status
  }

  return statuses
}

export const createReferralRequest = async (
  member: TrMember,
  opportunityId: string,
  message?: string,
) => {
  const profile = await getProfileForMember(member.id)
  if (!profile) {
    throw new PolicyViolationError('Create a profile before requesting a referral')
  }

  const opportunity = await getOpportunity(opportunityId)
  if (opportunity.status !== 'published') {
    throw new PolicyViolationError('Opportunity is not available')
  }

  const opportunityInternalId = opportunity.id
  const referrerId = resolveRelationId(opportunity.referrer)
  if (sameRelationId(referrerId, member.id)) {
    throw new PolicyViolationError('Cannot request referral for your own opportunity')
  }

  const activeRows = await query(
    `SELECT id FROM tr_referral_requests
     WHERE opportunity = $1::int AND candidate = $2::int AND NOT (status = ANY($3))
     LIMIT 1`,
    [Number(opportunityInternalId), Number(member.id), [...INACTIVE_REFERRAL_REQUEST_STATUSES]],
  )
  if (activeRows[0]) {
    throw new PolicyViolationError('Active request already exists')
  }

  const previousInactiveRows = await query(
    `SELECT id FROM tr_referral_requests
     WHERE opportunity = $1::int AND candidate = $2::int AND status = ANY($3)
     LIMIT 1`,
    [Number(opportunityInternalId), Number(member.id), [...INACTIVE_REFERRAL_REQUEST_STATUSES]],
  )
  const repeat = previousInactiveRows.length > 0

  await assertReferralRequestQuotas(member)

  const payload = withPublicIdOnCreate({
    opportunity: Number(opportunityInternalId),
    candidate: Number(member.id),
    profile: Number(profile.id),
    message: validateRequestMessage(message)?.trim() ?? '',
  })

  const createdRows = await query<DbRow>(
    `INSERT INTO tr_referral_requests (public_id, opportunity, candidate, profile, message, status)
     VALUES ($1, $2::int, $3::int, $4::int, $5, 'new')
     RETURNING ${REQUEST_FLAT_RETURNING}`,
    [payload.public_id, payload.opportunity, payload.candidate, payload.profile, payload.message],
  )

  const referrerInternalId = referrerId
  if (referrerInternalId) {
    // Сбой уведомления реферера не откатывает созданную заявку.
    try {
      const referrerRows = await query<{ telegram_id: unknown; display_name: string | null }>(
        'SELECT telegram_id, display_name FROM tr_members WHERE id = $1::int LIMIT 1',
        [referrerInternalId],
      )
      const referrer = referrerRows[0]
      if (referrer?.telegram_id != null) {
        await notifyReferrerAboutReferralRequest({
          referrerTelegramId: Number(referrer.telegram_id),
          candidateDisplayName: member.display_name,
          opportunityTitle: opportunity.title,
          requestMessage: message,
          repeat,
          requestId: toStr(createdRows[0]?.public_id) ?? payload.public_id,
          opportunityId: toStr(opportunity.public_id),
        })
      }
    } catch (error) {
      console.error('[referral] referrer notification lookup failed', error)
    }
  }

  return normalizeFlatRequestRow(createdRows[0])
}

// Для DM на смену статуса нужны не только id сторон, но и то, как их назвать
// и куда писать: telegram_id и display_name обеих сторон + заголовок возможности.
const STATUS_NOTIFY_SELECT = `
  SELECT
    r.id,
    r.public_id,
    r.opportunity,
    r.candidate,
    r.profile,
    r.message,
    r.status,
    r.completed_at,
    r.date_created,
    r.date_updated,
    opp.title AS opp_title,
    opp.public_id AS opp_public_id,
    oref.id AS ref_id,
    oref.telegram_id AS ref_telegram_id,
    oref.display_name AS ref_display_name,
    cand.id AS cand_id,
    cand.telegram_id AS cand_telegram_id,
    cand.display_name AS cand_display_name
  FROM tr_referral_requests r
  LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity
  LEFT JOIN tr_members oref ON oref.id = opp.referrer
  LEFT JOIN tr_members cand ON cand.id = r.candidate
`

// Для стороны фидбека достаточно id реферера и кандидата.
const REQUEST_ACTOR_SELECT = `
  SELECT
    r.id,
    r.public_id,
    r.opportunity,
    r.candidate,
    r.profile,
    r.message,
    r.status,
    r.completed_at,
    r.date_created,
    r.date_updated,
    oref.id AS ref_id,
    cand.id AS cand_id
  FROM tr_referral_requests r
  LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity
  LEFT JOIN tr_members oref ON oref.id = opp.referrer
  LEFT JOIN tr_members cand ON cand.id = r.candidate
`

type NotifyMember = { telegram_id?: number | null; display_name?: string | null }

type RequestNotifyRow = DbRow & {
  id: number | string
  public_id: string
  opportunity: number | string
  candidate: number | string
  profile: number | string
  message: string | null
  status: ReferralRequestStatus
  completed_at: Date | string | null
  date_created: Date | string | null
  date_updated: Date | string | null
  opp_title?: string | null
  opp_public_id?: string | null
  ref_id: number | string | null
  ref_telegram_id?: number | string | null
  ref_display_name?: string | null
  cand_id: number | string | null
  cand_telegram_id?: number | string | null
  cand_display_name?: string | null
}

const normalizeStatusNotifyRequest = (row: RequestNotifyRow): TrReferralRequest =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    opportunity: {
      public_id: toStr(row.opp_public_id),
      title: row.opp_title ?? null,
      referrer:
        row.ref_id == null
          ? null
          : {
              id: String(row.ref_id),
              telegram_id: toNum(row.ref_telegram_id),
              display_name: row.ref_display_name ?? null,
            },
    },
    candidate:
      row.cand_id == null
        ? null
        : {
            id: String(row.cand_id),
            telegram_id: toNum(row.cand_telegram_id),
            display_name: row.cand_display_name ?? null,
          },
    profile: toStr(row.profile),
    message: row.message ?? null,
    status: row.status,
    completed_at: toIso(row.completed_at),
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
  }) as TrReferralRequest

const normalizeRequestActorRequest = (row: RequestNotifyRow): TrReferralRequest =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    opportunity: {
      referrer: row.ref_id == null ? null : { id: String(row.ref_id) },
    },
    candidate: row.cand_id == null ? null : { id: String(row.cand_id) },
    profile: toStr(row.profile),
    message: row.message ?? null,
    status: row.status,
    completed_at: toIso(row.completed_at),
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
  }) as TrReferralRequest

const asNotifyMember = (value: unknown): NotifyMember | null =>
  typeof value === 'object' && value !== null ? (value as NotifyMember) : null

const notifyOppositeSideOnStatusChange = async (
  status: ReferralRequestStatus,
  request: TrReferralRequest,
): Promise<void> => {
  const opportunity =
    typeof request.opportunity === 'object' && request.opportunity !== null
      ? request.opportunity
      : null
  const title = opportunity?.title ?? 'Возможность'
  const candidate = asNotifyMember(request.candidate)
  const referrer = opportunity ? asNotifyMember(opportunity.referrer) : null
  const requestId = toStr(request.public_id)
  const opportunityId = toStr(opportunity?.public_id)

  const dm = async (
    member: NotifyMember | null,
    send: (telegramId: number) => Promise<void>,
  ): Promise<void> => {
    if (member?.telegram_id == null) {
      return
    }
    await send(Number(member.telegram_id))
  }

  if (status === 'referred' || status === 'rejected') {
    await dm(candidate, (candidateTelegramId) =>
      notifyCandidateAboutReferralStatus({
        candidateTelegramId,
        status,
        opportunityTitle: title,
        referrerDisplayName: referrer?.display_name ?? null,
        requestId,
        opportunityId,
      }),
    )
    return
  }

  if (status === 'completed') {
    await dm(candidate, (telegramId) =>
      notifyReferralRequestCompleted({
        telegramId,
        counterpartName: referrer?.display_name ?? 'Реферер',
        opportunityTitle: title,
        recipientRole: 'candidate',
        requestId,
        opportunityId,
      }),
    )
    await dm(referrer, (telegramId) =>
      notifyReferralRequestCompleted({
        telegramId,
        counterpartName: candidate?.display_name ?? 'Кандидат',
        opportunityTitle: title,
        recipientRole: 'referrer',
        requestId,
        opportunityId,
      }),
    )
  }
}

// Профиль нужен только ради is_anonymous; member — чтобы разложить профили по сторонам.
type AnnounceProfileRow = { member: string; is_anonymous: boolean | null }

// Шаг анонса закрытия: единственный try/catch, ошибки не валят переход статуса.
// Профили нужны только ради анонимности сторон, поэтому флаг читается до запроса.
const announceCompletedRequest = async (
  request: TrReferralRequest,
  actorIds: { referrerId: string; candidateId: string },
): Promise<void> => {
  try {
    if (getHubConfig().features.announcements !== true) {
      return
    }
    const profileRows = await query<{ member: unknown; is_anonymous: boolean | null }>(
      'SELECT member, is_anonymous FROM tr_profiles WHERE member = ANY($1::int[])',
      [[actorIds.referrerId, actorIds.candidateId]],
    )
    const profiles = profileRows.map(
      (row): AnnounceProfileRow => ({
        member: String(row.member),
        is_anonymous: row.is_anonymous ?? null,
      }),
    )
    const profileFor = (memberId: string) =>
      profiles.find((profile) => sameRelationId(profile.member, memberId)) ?? null
    const opportunity =
      typeof request.opportunity === 'object' && request.opportunity !== null
        ? request.opportunity
        : null
    const candidate = asNotifyMember(request.candidate)
    const referrer = opportunity ? asNotifyMember(opportunity.referrer) : null

    await announceReferralCompleted({
      title: opportunity?.title ?? 'Возможность',
      requestId: request.public_id != null ? String(request.public_id) : null,
      referrer: {
        memberId: actorIds.referrerId,
        displayName: referrer?.display_name ?? null,
        profile: profileFor(actorIds.referrerId),
      },
      candidate: {
        memberId: actorIds.candidateId,
        displayName: candidate?.display_name ?? null,
        profile: profileFor(actorIds.candidateId),
      },
    })
  } catch (error) {
    console.error('[hub-announce] referral-completed failed', error)
  }
}

const resolveRequestActorIds = (
  request: TrReferralRequest,
): { referrerId: string; candidateId: string } | null => {
  const candidateId = resolveRelationId(request.candidate)
  const referrerId =
    typeof request.opportunity === 'object'
      ? resolveRelationId(request.opportunity.referrer)
      : null

  if (!referrerId || !candidateId) {
    return null
  }

  return { referrerId, candidateId }
}

export type ReferralRequestLookup = {
  item: TrReferralRequest
  direction: 'incoming' | 'outgoing'
}

export const getReferralRequestForMember = async (
  member: TrMember,
  requestPublicId: string,
): Promise<ReferralRequestLookup | null> => {
  const rows = await query<DbRow>(
    // r.public_id — uuid-колонка: сравнение с $1::text даёт 42883 (uuid = text);
    // нетипизированный $1 Postgres выводит как uuid из контекста колонки.
    `${REQUEST_LIST_SELECT} WHERE r.public_id = $1 AND (r.candidate = $2::int OR opp.referrer = $2::int)
     LIMIT 1`,
    [requestPublicId, member.id],
  )

  const request = rows[0] ? normalizeRequestRow(rows[0]) : null
  if (!request) {
    return null
  }

  const actorIds = resolveRequestActorIds(request)
  if (!actorIds) {
    return null
  }

  if (sameRelationId(member.id, actorIds.candidateId)) {
    return { item: request, direction: 'outgoing' }
  }

  if (sameRelationId(member.id, actorIds.referrerId)) {
    return { item: redactAnonymousRequest(request), direction: 'incoming' }
  }

  return null
}

export const updateReferralRequestStatus = async (
  member: TrMember,
  requestPublicId: string,
  status: ReferralRequestStatus,
) => {
  const requestInternalId = await resolveInternalIdOrThrow(
    'tr_referral_requests',
    requestPublicId,
  )
  const rows = await query<RequestNotifyRow>(
    `${STATUS_NOTIFY_SELECT} WHERE r.id = $1::int LIMIT 1`,
    [Number(requestInternalId)],
  )
  const request = rows[0] ? normalizeStatusNotifyRequest(rows[0]) : null
  if (!request) {
    throw new Error('Request not found')
  }

  const actorIds = resolveRequestActorIds(request)
  if (!actorIds) {
    throw new Error('Request not found')
  }

  const actor = resolveRequestActor(member.id, actorIds.referrerId, actorIds.candidateId)
  if (!actor) {
    throw new Error('Forbidden')
  }

  assertTransition(request.status, status, actor)

  // Повтор той же смены (from === to): строка уже в запрошенном статусе —
  // возвращаем её как есть, без UPDATE, DM и анонса.
  if (request.status === status) {
    return normalizeFlatRequestRow(rows[0])
  }

  // Предикат гонки связывает PRE-READ статус ($4/$3), а не целевой ($2):
  // строка затрагивается только если статус в БД всё ещё тот, что мы читали.
  const updatedRows =
    status === 'completed'
      ? await query<DbRow>(
          `UPDATE tr_referral_requests SET status = $2, completed_at = $3 WHERE id = $1 AND status = $4
           RETURNING ${REQUEST_FLAT_RETURNING}`,
          [requestInternalId, status, new Date().toISOString(), request.status],
        )
      : await query<DbRow>(
          `UPDATE tr_referral_requests SET status = $2 WHERE id = $1 AND status = $3
           RETURNING ${REQUEST_FLAT_RETURNING}`,
          [requestInternalId, status, request.status],
        )

  if (!updatedRows[0]) {
    // Ноль затронутых строк — статус уже меняли. Перечитываем текущее состояние.
    const rereadRows = await query<DbRow>(
      `SELECT ${REQUEST_FLAT_RETURNING} FROM tr_referral_requests WHERE id = $1::int LIMIT 1`,
      [requestInternalId],
    )
    if (!rereadRows[0]) {
      throw new Error('Request not found')
    }
    const current = normalizeFlatRequestRow(rereadRows[0])
    if (current.status === status) {
      // Заявку уже перевели в запрошенный статус — идемпотентный no-op.
      return current
    }
    // Иначе переход устарел: против текущего статуса он невалиден.
    throw new PolicyViolationError(
      `Cannot change request status from ${current.status} to ${status}`,
    )
  }
  const updated = normalizeFlatRequestRow(updatedRows[0])

  // Уведомление — после записи статуса и внутри try/catch в самих хелперах:
  // сбой отправки не должен откатывать переход.
  await notifyOppositeSideOnStatusChange(status, request)

  // Анонс в общий чат — отдельный шаг после DM и вне веток по telegram_id:
  // закрытие пары видно чату, даже если обе стороны недоступны в Telegram.
  if (request.status !== 'completed' && status === 'completed') {
    await announceCompletedRequest(request, actorIds)
  }

  return updated
}

const FEEDBACK_FLAT_RETURNING = `id, public_id, request, author, author_side, rating, text, would_recommend, date_created, date_updated`

/** Плоская строка tr_referral_feedback (INSERT/UPDATE RETURNING). */
const normalizeFlatFeedbackRow = (row: Record<string, unknown>): TrReferralFeedback =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    request: toStr(row.request),
    author: toStr(row.author),
    author_side: row.author_side,
    rating: row.rating,
    text: row.text,
    would_recommend: row.would_recommend,
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
  }) as TrReferralFeedback

/** Nested-шейп feedbackFields: author — member-row, request — joined request
 *  (candidate и referrer — member-row'и; company разворачивается только
 *  в authored/detail-варианте, как сегодня в field-list'ах). */
const feedbackListSelect = (includeCompany: boolean): string =>
  [
    'SELECT',
    '  fb.id,',
    '  fb.public_id,',
    '  fb.request,',
    '  fb.author,',
    '  fb.author_side,',
    '  fb.rating,',
    '  fb.text,',
    '  fb.would_recommend,',
    '  fb.date_created,',
    '  fb.date_updated,',
    `  ${memberSelectColumns('fbauthor', 'author_')},`,
    '  r.id AS req_id,',
    '  r.public_id AS req_public_id,',
    '  r.opportunity AS req_opportunity,',
    '  r.candidate AS req_candidate,',
    '  r.profile AS req_profile,',
    '  r.message AS req_message,',
    '  r.status AS req_status,',
    '  r.completed_at AS req_completed_at,',
    '  r.date_created AS req_date_created,',
    '  r.date_updated AS req_date_updated,',
    `  ${memberSelectColumns('rcand', 'req_cand_')},`,
    '  opp.id AS req_opp_id,',
    '  opp.public_id AS req_opp_public_id,',
    '  opp.referrer AS req_opp_referrer,',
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
    ...(includeCompany ? [`  ${dictionarySelect('oc', 'req_opp_company_')},`] : []),
    `  ${memberSelectColumns('oref', 'req_opp_referrer_')}`,
    'FROM tr_referral_feedback fb',
    'LEFT JOIN tr_members fbauthor ON fbauthor.id = fb.author',
    'LEFT JOIN tr_referral_requests r ON r.id = fb.request',
    'LEFT JOIN tr_members rcand ON rcand.id = r.candidate',
    'LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity',
    ...(includeCompany ? ['LEFT JOIN tr_companies oc ON oc.id = opp.company'] : []),
    'LEFT JOIN tr_members oref ON oref.id = opp.referrer',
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

export const createReferralFeedback = async (
  member: TrMember,
  requestId: string,
  input: { rating: number; text: string; wouldRecommend: boolean },
) => {
  if (!getHubConfig().features.feedback) {
    throw new PolicyViolationError('Feedback is disabled for this hub')
  }

  if (input.rating < 1 || input.rating > 5) {
    throw new PolicyViolationError('Rating must be between 1 and 5')
  }

  const text = validateFeedbackText(input.text)

  const requestInternalId = await resolveInternalIdOrThrow('tr_referral_requests', requestId)
  const rows = await query<RequestNotifyRow>(
    `${REQUEST_ACTOR_SELECT} WHERE r.id = $1::int LIMIT 1`,
    [Number(requestInternalId)],
  )
  const request = rows[0] ? normalizeRequestActorRequest(rows[0]) : null
  if (!request) {
    throw new Error('Request not found')
  }

  if (!FEEDBACK_ELIGIBLE_STATUSES.has(request.status)) {
    throw new PolicyViolationError('Feedback is not available for this request status', 409)
  }

  const actorIds = resolveRequestActorIds(request)
  if (!actorIds) {
    throw new Error('Request not found')
  }

  const { referrerId, candidateId } = actorIds

  let authorSide: FeedbackSide | null = null
  if (sameRelationId(member.id, referrerId)) {
    authorSide = 'referrer'
  } else if (sameRelationId(member.id, candidateId)) {
    authorSide = 'candidate'
  }

  if (!authorSide) {
    throw new Error('Forbidden')
  }

  const existingRows = await query(
    'SELECT id FROM tr_referral_feedback WHERE request = $1::int AND author_side = $2 LIMIT 1',
    [Number(requestInternalId), authorSide],
  )
  if (existingRows[0]) {
    throw new PolicyViolationError('Feedback already submitted', 409)
  }

  const payload = withPublicIdOnCreate({
    request: Number(requestInternalId),
    author: Number(member.id),
    author_side: authorSide,
    rating: input.rating,
    text,
    would_recommend: input.wouldRecommend,
  })

  try {
    const insertedRows = await query<DbRow>(
      `INSERT INTO tr_referral_feedback (public_id, request, author, author_side, rating, text, would_recommend)
       VALUES ($1, $2::int, $3::int, $4, $5, $6, $7)
       RETURNING ${FEEDBACK_FLAT_RETURNING}`,
      [
        payload.public_id,
        payload.request,
        payload.author,
        payload.author_side,
        payload.rating,
        payload.text,
        payload.would_recommend,
      ],
    )
    return normalizeFlatFeedbackRow(insertedRows[0])
  } catch (error) {
    // Бэкстоп на unique (request, author_side): гонка двух отзывов одной стороны.
    if (isUniqueViolation(error)) {
      throw new PolicyViolationError('Feedback already submitted', 409)
    }
    throw error
  }
}

export const listReferralFeedback = async (
  member: TrMember,
  options?: {
    authoredPage?: number
    authoredPageSize?: number
    aboutMePage?: number
    aboutMePageSize?: number
  },
): Promise<{
  authored: PaginatedResult<TrReferralFeedback>
  aboutMe: PaginatedResult<TrReferralFeedback>
}> => {
  const emptyPage = (page: number, pageSize: number): PaginatedResult<TrReferralFeedback> =>
    toPaginatedResult([], 0, page, pageSize)

  if (!getHubConfig().features.feedback) {
    const pageSize = options?.authoredPageSize ?? 10
    return {
      authored: emptyPage(options?.authoredPage ?? 1, pageSize),
      aboutMe: emptyPage(options?.aboutMePage ?? 1, options?.aboutMePageSize ?? pageSize),
    }
  }

  const authoredPage = options?.authoredPage ?? 1
  const authoredPageSize = options?.authoredPageSize ?? 10
  const aboutMePage = options?.aboutMePage ?? 1
  const aboutMePageSize = options?.aboutMePageSize ?? 10

  const [authoredRows, authoredCountRows] = await Promise.all([
    query<DbRow>(
      `${feedbackListSelect(true)} WHERE fb.author = $1::int ORDER BY fb.date_created DESC, fb.id DESC LIMIT $2 OFFSET $3`,
      [member.id, authoredPageSize, (authoredPage - 1) * authoredPageSize],
    ),
    query<{ count: string | number }>(
      'SELECT COUNT(*) AS count FROM tr_referral_feedback WHERE author = $1::int',
      [member.id],
    ),
  ])

  const aboutMeWhere =
    'WHERE (r.candidate = $1::int OR opp.referrer = $1::int) AND fb.author <> $1::int'
  const [aboutMeRows, aboutMeCountRows] = await Promise.all([
    query<DbRow>(
      `${feedbackListSelect(false)} ${aboutMeWhere} ORDER BY fb.date_created DESC, fb.id DESC LIMIT $2 OFFSET $3`,
      [member.id, aboutMePageSize, (aboutMePage - 1) * aboutMePageSize],
    ),
    query<{ count: string | number }>(
      `SELECT COUNT(*) AS count
       FROM tr_referral_feedback fb
       LEFT JOIN tr_referral_requests r ON r.id = fb.request
       LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity
       ${aboutMeWhere}`,
      [member.id],
    ),
  ])

  return {
    authored: toPaginatedResult(
      authoredRows.map((row) => readFeedbackRow(row)),
      Number(authoredCountRows[0]?.count ?? 0),
      authoredPage,
      authoredPageSize,
    ),
    aboutMe: toPaginatedResult(
      aboutMeRows.map((row) => readFeedbackRow(row)),
      Number(aboutMeCountRows[0]?.count ?? 0),
      aboutMePage,
      aboutMePageSize,
    ),
  }
}

type ReferralRequestCursor = {
  dateCreated: string
  id: unknown
}

const readExactTimestampText = (value: unknown): string => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error('Referral request timestamp text is missing')
  }
  return value
}

const fetchReferralRequestSnapshot = async (
  memberId: string,
  whereSql: string,
): Promise<ReferralRequestCursor | null> => {
  const rows = await query<{ date_created_text: unknown; id: unknown }>(
    `SELECT r.date_created::text AS date_created_text, r.id
     FROM tr_referral_requests r
     LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity
     WHERE ${whereSql}
     ORDER BY r.date_created DESC, r.id DESC
     LIMIT 1`,
    [memberId],
  )
  const row = rows[0]
  if (!row) {
    return null
  }
  return { dateCreated: readExactTimestampText(row.date_created_text), id: row.id }
}

const fetchAllReferralRequestRows = async (
  memberId: string,
  whereSql: string,
): Promise<DbRow[]> => {
  const snapshot = await fetchReferralRequestSnapshot(memberId, whereSql)
  if (!snapshot) {
    return []
  }

  const rows: DbRow[] = []
  let cursor: ReferralRequestCursor | null = null

  while (true) {
    const page: DbRow[] = cursor
      ? await query<DbRow>(
          `${REQUEST_LIST_SELECT} WHERE ${whereSql} AND (r.date_created, r.id) <= ($2::timestamptz, $3) AND (r.date_created, r.id) < ($4::timestamptz, $5) ORDER BY r.date_created DESC, r.id DESC LIMIT $6`,
          [
            memberId,
            snapshot.dateCreated,
            snapshot.id,
            cursor.dateCreated,
            cursor.id,
            MAX_LIST_FETCH,
          ],
        )
      : await query<DbRow>(
          `${REQUEST_LIST_SELECT} WHERE ${whereSql} AND (r.date_created, r.id) <= ($2::timestamptz, $3) ORDER BY r.date_created DESC, r.id DESC LIMIT $4`,
          [memberId, snapshot.dateCreated, snapshot.id, MAX_LIST_FETCH],
        )
    rows.push(...page)
    if (page.length < MAX_LIST_FETCH) {
      break
    }
    const last = page[page.length - 1]
    cursor = { dateCreated: readExactTimestampText(last.date_created_text), id: last.id }
  }

  return rows
}

const listAllReferralRequestsForEligibility = async (
  member: TrMember,
): Promise<{ incoming: TrReferralRequest[]; outgoing: TrReferralRequest[] }> => {
  const outgoingRows = await fetchAllReferralRequestRows(member.id, 'r.candidate = $1::int')

  const incomingRows =
    member.role === 'candidate'
      ? []
      : await fetchAllReferralRequestRows(member.id, 'opp.referrer = $1::int')

  return {
    outgoing: outgoingRows.map((row) => normalizeRequestRow(row)),
    incoming: incomingRows
      .map((row) => normalizeRequestRow(row))
      .map((request) => redactAnonymousRequest(request)),
  }
}

const fetchAllAuthoredFeedbackRequestIds = async (memberId: string): Promise<string[]> => {
  const snapshotRows = await query<{ id: unknown }>(
    `SELECT id FROM tr_referral_feedback WHERE author = $1::int ORDER BY id DESC LIMIT 1`,
    [memberId],
  )
  const snapshotId = snapshotRows[0]?.id
  if (snapshotId == null) {
    return []
  }

  const reviewedIds: string[] = []
  let cursorId = 0

  while (true) {
    const rows = await query<{ id: unknown; request: unknown }>(
      `SELECT id, request FROM tr_referral_feedback WHERE author = $1::int AND id <= $2 AND id > $3 ORDER BY id LIMIT $4`,
      [memberId, snapshotId, cursorId, MAX_LIST_FETCH],
    )

    reviewedIds.push(
      ...rows
        .map((row) => toStr(row.request))
        .filter((id): id is string => Boolean(id)),
    )

    if (rows.length < MAX_LIST_FETCH) {
      break
    }
    cursorId = Number(rows[rows.length - 1]?.id ?? cursorId)
  }

  return reviewedIds
}

export const listEligibleFeedbackRequests = async (
  member: TrMember,
): Promise<TrReferralRequest[]> => {
  if (!getHubConfig().features.feedback) {
    return []
  }

  const [requests, reviewedRequestIds] = await Promise.all([
    listAllReferralRequestsForEligibility(member),
    fetchAllAuthoredFeedbackRequestIds(member.id),
  ])

  return filterEligibleFeedbackRequests(requests, reviewedRequestIds)
}

export const getReferralFeedback = async (
  publicId: string,
): Promise<TrReferralFeedback | null> => {
  if (!getHubConfig().features.feedback) {
    return null
  }

  // Только «Not found» от резолва public id означает «нет такого фидбека»;
  // прочие сбои БД наружу — клиент отличает 404 от ошибки сервера.
  let internalId: string
  try {
    internalId = await resolveInternalIdOrThrow('tr_referral_feedback', publicId)
  } catch (error) {
    if (error instanceof Error && error.message === 'Not found') {
      return null
    }
    throw error
  }
  const rows = await query<DbRow>(
    `${feedbackListSelect(true)} WHERE fb.id = $1::int LIMIT 1`,
    [Number(internalId)],
  )
  return rows[0] ? readFeedbackRow(rows[0]) : null
}

export const updateReferralFeedback = async (
  member: TrMember,
  feedbackId: string,
  input: { rating: number; text: string; wouldRecommend: boolean },
) => {
  if (!getHubConfig().features.feedback) {
    throw new PolicyViolationError('Feedback is disabled for this hub')
  }

  if (input.rating < 1 || input.rating > 5) {
    throw new PolicyViolationError('Rating must be between 1 and 5')
  }

  const text = validateFeedbackText(input.text)
  const feedbackInternalId = await resolveInternalIdOrThrow('tr_referral_feedback', feedbackId)
  const items = await query(
    `SELECT id FROM tr_referral_feedback WHERE id = $1::int AND author = $2::int LIMIT 1`,
    [Number(feedbackInternalId), Number(member.id)],
  )
  if (!items[0]) {
    throw new Error('Feedback not found')
  }

  const updatedRows = await query<DbRow>(
    `UPDATE tr_referral_feedback SET rating = $2, text = $3, would_recommend = $4 WHERE id = $1
     RETURNING ${FEEDBACK_FLAT_RETURNING}`,
    [feedbackInternalId, input.rating, text, input.wouldRecommend],
  )
  return normalizeFlatFeedbackRow(updatedRows[0])
}

export const deleteReferralFeedback = async (member: TrMember, feedbackId: string) => {
  if (!getHubConfig().features.feedback) {
    throw new PolicyViolationError('Feedback is disabled for this hub')
  }

  const feedbackInternalId = await resolveInternalIdOrThrow('tr_referral_feedback', feedbackId)
  const items = await query(
    'SELECT id FROM tr_referral_feedback WHERE id = $1::int AND author = $2::int LIMIT 1',
    [Number(feedbackInternalId), Number(member.id)],
  )
  if (!items[0]) {
    throw new Error('Feedback not found')
  }

  await query('DELETE FROM tr_referral_feedback WHERE id = $1::int', [feedbackInternalId])
}
