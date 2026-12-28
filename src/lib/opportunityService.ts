import { announceOpportunityPublished } from './communityAnnounce'
import { isForeignKeyViolation, query, transaction } from './db'
import type { Transaction } from './db'
import { getHubConfig } from './hubConfig'
import { validateOpportunityInput } from './inputValidation'
import { PolicyViolationError } from './hubPolicies'
import type { MatchingProfileInput } from './matchingProfile'
import {
  attachOpportunityMatches,
  EMPTY_MATCHED_FIELDS,
  sortOpportunitiesByMatch,
} from './opportunityMatch'
import { resolveInternalIdOrThrow, withPublicIdOnCreate } from './publicId'
import { resolveRelationId, sameRelationId } from './relationId'
import type { DictionaryItem, OpportunityStatus, TrMember, TrOpportunity } from './types'
import { resolveSkillIds } from './utils'
import {
  MAX_LIST_FETCH,
  type PaginatedResult,
  slicePage,
  toPaginatedResult,
} from './listPagination'
import {
  assertDuplicateOpportunity,
  assertOpportunityQuotas,
} from './quotaService'

export type OpportunityInput = {
  companyId: string
  roleId?: string | null
  gradeId?: string | null
  locationId?: string | null
  workFormatId?: string | null
  skillIds?: string[]
  title: string
  referralBonus?: string | null
  interviewNotes?: string | null
  vacancyUrl?: string | null
  status?: OpportunityStatus
}

type DictionaryRow = {
  id: number | string | null
  name: string | null
  slug: string | null
  status: string | null
  sort: number | null
}

type JoinedOpportunityRow = {
  id: number | string
  public_id: string
  title: string
  status: OpportunityStatus
  referral_bonus: string | null
  interview_notes: string | null
  vacancy_url: string | null
  date_created: Date | string | null
  date_updated: Date | string | null
  company_dict_id: number | null
  company_dict_name: string | null
  company_dict_slug: string | null
  company_dict_status: string | null
  company_dict_sort: number | null
  role_dict_id: number | null
  role_dict_name: string | null
  role_dict_slug: string | null
  role_dict_status: string | null
  role_dict_sort: number | null
  grade_dict_id: number | null
  grade_dict_name: string | null
  grade_dict_slug: string | null
  grade_dict_status: string | null
  grade_dict_sort: number | null
  location_dict_id: number | null
  location_dict_name: string | null
  location_dict_slug: string | null
  location_dict_status: string | null
  location_dict_sort: number | null
  work_format_dict_id: number | null
  work_format_dict_name: string | null
  work_format_dict_slug: string | null
  work_format_dict_status: string | null
  work_format_dict_sort: number | null
  referrer_ref_id: number | null
  referrer_public_id: string | null
  referrer_display_name: string | null
  referrer_telegram_username: string | null
  referrer_role: string | null
  referrer_is_active: boolean | null
  skills: unknown
}

// Joined-SELECT, заменяющий dot-path opportunityFields из Directus («Прямые замены»):
// словари — ровно колонки tr_*-таблицы (как 'company.*'), referrer — ровно поля
// field-list, скиллы — junction в шейпе [{ tr_skills_id: { id, name } }], пусто → [].
const OPPORTUNITY_LIST_SELECT = `
  SELECT
    o.id,
    o.public_id,
    o.title,
    o.status,
    o.referral_bonus,
    o.interview_notes,
    o.vacancy_url,
    o.date_created,
    o.date_updated,
    company.id   AS company_dict_id,
    company.name AS company_dict_name,
    company.slug AS company_dict_slug,
    company.status AS company_dict_status,
    company.sort AS company_dict_sort,
    role_dict.id   AS role_dict_id,
    role_dict.name AS role_dict_name,
    role_dict.slug AS role_dict_slug,
    role_dict.status AS role_dict_status,
    role_dict.sort AS role_dict_sort,
    grade_dict.id   AS grade_dict_id,
    grade_dict.name AS grade_dict_name,
    grade_dict.slug AS grade_dict_slug,
    grade_dict.status AS grade_dict_status,
    grade_dict.sort AS grade_dict_sort,
    location_dict.id   AS location_dict_id,
    location_dict.name AS location_dict_name,
    location_dict.slug AS location_dict_slug,
    location_dict.status AS location_dict_status,
    location_dict.sort AS location_dict_sort,
    work_format_dict.id   AS work_format_dict_id,
    work_format_dict.name AS work_format_dict_name,
    work_format_dict.slug AS work_format_dict_slug,
    work_format_dict.status AS work_format_dict_status,
    work_format_dict.sort AS work_format_dict_sort,
    referrer.id AS referrer_ref_id,
    referrer.public_id AS referrer_public_id,
    referrer.display_name AS referrer_display_name,
    referrer.telegram_username AS referrer_telegram_username,
    referrer.role AS referrer_role,
    referrer.is_active AS referrer_is_active,
    COALESCE(skill_agg.skills, '[]'::json) AS skills
  FROM tr_opportunities o
  LEFT JOIN tr_companies company ON company.id = o.company
  LEFT JOIN tr_roles role_dict ON role_dict.id = o.role
  LEFT JOIN tr_grades grade_dict ON grade_dict.id = o.grade
  LEFT JOIN tr_locations location_dict ON location_dict.id = o.location
  LEFT JOIN tr_work_formats work_format_dict ON work_format_dict.id = o.work_format
  LEFT JOIN tr_members referrer ON referrer.id = o.referrer
  LEFT JOIN LATERAL (
    SELECT json_agg(
      json_build_object('tr_skills_id', json_build_object('id', s.id, 'name', s.name))
    ) AS skills
    FROM tr_opportunities_tr_skills jts
    JOIN tr_skills s ON s.id = jts.tr_skills_id
    WHERE jts.tr_opportunities_id = o.id
  ) skill_agg ON TRUE
`

const toIso = (value: Date | string | null): string | null =>
  value instanceof Date ? value.toISOString() : (value ?? null)

const dictionaryRef = (
  row: DictionaryRow,
): DictionaryItem | null =>
  row.id == null
    ? null
    : {
        id: String(row.id),
        name: String(row.name),
        slug: row.slug,
        status: row.status,
        sort: row.sort,
      }

/** Ровно поля referrer из opportunityFields — не вся строка tr_members. */
const referrerRef = (row: JoinedOpportunityRow): TrOpportunity['referrer'] | null =>
  row.referrer_ref_id == null
    ? null
    : {
        id: String(row.referrer_ref_id),
        public_id: row.referrer_public_id,
        display_name: row.referrer_display_name ?? '',
        telegram_username: row.referrer_telegram_username,
        role: row.referrer_role,
        is_active: row.referrer_is_active,
      } as TrMember

const skillsRef = (value: unknown): TrOpportunity['skills'] => {
  if (!Array.isArray(value)) {
    return []
  }
  return value.map((entry) => {
    const related =
      (entry as { tr_skills_id?: { id: unknown; name: unknown } | null } | null)
        ?.tr_skills_id ?? null
    if (!related) {
      return entry
    }
    return {
      tr_skills_id: {
        id: String(related.id),
        name: String(related.name ?? related.id),
      },
    }
  }) as TrOpportunity['skills']
}

const normalizeOpportunityRow = (row: JoinedOpportunityRow): TrOpportunity =>
  ({
    id: String(row.id),
    public_id: String(row.public_id),
    title: row.title,
    status: row.status,
    referral_bonus: row.referral_bonus,
    interview_notes: row.interview_notes,
    vacancy_url: row.vacancy_url,
    date_created: toIso(row.date_created),
    date_updated: toIso(row.date_updated),
    company: dictionaryRef({
      id: row.company_dict_id,
      name: row.company_dict_name,
      slug: row.company_dict_slug,
      status: row.company_dict_status,
      sort: row.company_dict_sort,
    }),
    role: dictionaryRef({
      id: row.role_dict_id,
      name: row.role_dict_name,
      slug: row.role_dict_slug,
      status: row.role_dict_status,
      sort: row.role_dict_sort,
    }),
    grade: dictionaryRef({
      id: row.grade_dict_id,
      name: row.grade_dict_name,
      slug: row.grade_dict_slug,
      status: row.grade_dict_status,
      sort: row.grade_dict_sort,
    }),
    location: dictionaryRef({
      id: row.location_dict_id,
      name: row.location_dict_name,
      slug: row.location_dict_slug,
      status: row.location_dict_status,
      sort: row.location_dict_sort,
    }),
    work_format: dictionaryRef({
      id: row.work_format_dict_id,
      name: row.work_format_dict_name,
      slug: row.work_format_dict_slug,
      status: row.work_format_dict_status,
      sort: row.work_format_dict_sort,
    }),
    referrer: referrerRef(row),
    skills: skillsRef(row.skills),
  }) as TrOpportunity

const readOpportunityById = async (internalId: string | number): Promise<TrOpportunity> => {
  const rows = await query<JoinedOpportunityRow>(
    `${OPPORTUNITY_LIST_SELECT} WHERE o.id = $1 LIMIT 1`,
    [Number(internalId)],
  )
  const row = rows[0]
  if (!row) {
    throw new Error('Not found')
  }
  return normalizeOpportunityRow(row)
}

/** R2: сериализация одновременных публикаций одного реферера на время транзакции. */
const takePublishAdvisoryLock = async (tx: Transaction, memberId: string): Promise<void> => {
  await tx.query(
    "SELECT pg_advisory_xact_lock(hashtext('hub-opportunity-publish'), $1)",
    [Number(memberId)],
  )
}

const buildListWhere = (
  options: NonNullable<Parameters<typeof listOpportunities>[0]>,
): { where: string; params: unknown[] } => {
  const params: unknown[] = []
  const conditions: string[] = []

  if (options.referrerId) {
    params.push(Number(options.referrerId))
    conditions.push(`o.referrer = $${params.length}`)
  } else if (options.excludeReferrerId) {
    params.push(Number(options.excludeReferrerId))
    conditions.push(`o.referrer <> $${params.length}`)
  }

  if (options.status) {
    params.push(options.status)
    conditions.push(`o.status = $${params.length}`)
  } else if (!options.referrerId) {
    conditions.push(`o.status = 'published'`)
  }

  return {
    where: conditions.length === 0 ? '' : ` WHERE ${conditions.join(' AND ')}`,
    params,
  }
}

export const listOpportunities = async (options?: {
  matchProfile?: MatchingProfileInput
  status?: OpportunityStatus
  referrerId?: string
  excludeReferrerId?: string
  page?: number
  pageSize?: number
}): Promise<PaginatedResult<TrOpportunity & {
  matchScore: number
  matchedFields: typeof EMPTY_MATCHED_FIELDS
  matchedSkillIds: string[]
}>> => {
  const page = options?.page ?? 1
  const pageSize = options?.pageSize ?? 10
  const { where, params } = buildListWhere(options ?? {})

  if (options?.matchProfile) {
    // Путь matchProfile: без пагинации в SQL — до MAX_LIST_FETCH joined-строк,
    // сортировка и нарезка страницы в JS (как сегодня requestItems + slicePage).
    const rows = await query<JoinedOpportunityRow>(
      `${OPPORTUNITY_LIST_SELECT}${where} ORDER BY o.date_created DESC, o.id DESC LIMIT $${params.length + 1}`,
      [...params, MAX_LIST_FETCH],
    )
    const matched = sortOpportunitiesByMatch(
      attachOpportunityMatches(options.matchProfile, rows.map(normalizeOpportunityRow)),
    )
    return slicePage(matched, page, pageSize)
  }

  const [rows, countRows] = await Promise.all([
    query<JoinedOpportunityRow>(
      `${OPPORTUNITY_LIST_SELECT}${where} ORDER BY o.date_created DESC, o.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, (page - 1) * pageSize],
    ),
    query<{ count: string | number }>(
      `SELECT COUNT(*) AS count FROM tr_opportunities o${where}`,
      params,
    ),
  ])

  return toPaginatedResult(
    rows.map((row) => ({
      ...normalizeOpportunityRow(row),
      matchScore: 0,
      matchedFields: EMPTY_MATCHED_FIELDS,
      matchedSkillIds: [] as string[],
    })),
    Number(countRows[0]?.count ?? 0),
    page,
    pageSize,
  )
}

export const getOpportunity = async (publicId: string) => {
  const internalId = await resolveInternalIdOrThrow('tr_opportunities', publicId)
  return readOpportunityById(internalId)
}

const resolveOpportunityInternalId = (publicId: string) =>
  resolveInternalIdOrThrow('tr_opportunities', publicId)

const assertPublishedConstraints = async (
  member: TrMember,
  companyId: string,
  roleId: string | null | undefined,
  gradeId: string | null | undefined,
  executor: Transaction,
): Promise<void> => {
  await assertOpportunityQuotas(member, executor)
  await assertDuplicateOpportunity(member.id, companyId, roleId, gradeId, executor)
}

// Шаг анонса публикации: единственный try/catch, ошибки не валят бизнес-операцию.
const announcePublishedOpportunity = async (
  member: TrMember,
  title?: string | null,
  opportunityId?: string | null,
): Promise<void> => {
  try {
    if (getHubConfig().features.announcements !== true) {
      return
    }
    const profiles = await query<{ is_anonymous?: boolean | null }>(
      'SELECT is_anonymous FROM tr_profiles WHERE member = $1 LIMIT 1',
      [Number(member.id)],
    )
    await announceOpportunityPublished({
      title,
      opportunityId,
      referrer: {
        memberId: member.id,
        displayName: member.display_name,
        profile: profiles[0] ?? null,
      },
    })
  } catch (error) {
    console.error('[hub-announce] opportunity-published failed', error)
  }
}

export const createOpportunity = async (member: TrMember, input: OpportunityInput) => {
  if (member.role === 'candidate') {
    throw new Error('Only referrers can create opportunities')
  }

  const validated = validateOpportunityInput(input)
  const status = input.status ?? 'published'

  const payload = withPublicIdOnCreate({
    referrer: Number(member.id),
    company: Number(input.companyId),
    role: input.roleId != null ? Number(input.roleId) : null,
    grade: input.gradeId != null ? Number(input.gradeId) : null,
    location: input.locationId != null ? Number(input.locationId) : null,
    work_format: input.workFormatId != null ? Number(input.workFormatId) : null,
    title: validated.title,
    referral_bonus: validated.referralBonus,
    // семантика toDirectusTextField: опциональный текст — trim-нутая строка или ''
    interview_notes: validated.interviewNotes?.trim() ?? '',
    vacancy_url: validated.vacancyUrl,
    status,
  })

  const createdId = await transaction(async (tx) => {
    await takePublishAdvisoryLock(tx, member.id)
    if (status === 'published') {
      // проверки публикации — под advisory lock, в той же транзакции, что INSERT
      await assertPublishedConstraints(
        member,
        input.companyId,
        input.roleId,
        input.gradeId,
        tx,
      )
    }
    const rows = await tx.query<{ id: number | string }>(
      `INSERT INTO tr_opportunities
        (public_id, referrer, company, role, grade, location, work_format,
         title, referral_bonus, interview_notes, vacancy_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id`,
      [
        payload.public_id,
        payload.referrer,
        payload.company,
        payload.role,
        payload.grade,
        payload.location,
        payload.work_format,
        payload.title,
        payload.referral_bonus,
        payload.interview_notes,
        payload.vacancy_url,
        payload.status,
      ],
    )
    const opportunityId = rows[0].id
    for (const skillId of validated.skillIds) {
      await tx.query(
        'INSERT INTO tr_opportunities_tr_skills (tr_opportunities_id, tr_skills_id) VALUES ($1, $2)',
        [opportunityId, Number(skillId)],
      )
    }
    return opportunityId
  })

  const created = await readOpportunityById(createdId)

  if (status === 'published') {
    await announcePublishedOpportunity(
      member,
      created.title,
      created.public_id != null ? String(created.public_id) : null,
    )
  }

  return created
}

export const updateOpportunity = async (
  member: TrMember,
  publicId: string,
  input: Partial<OpportunityInput>,
) => {
  const internalId = await resolveOpportunityInternalId(publicId)
  const existing = await readOpportunityById(internalId)
  if (!sameRelationId(existing.referrer, member.id)) {
    throw new Error('Forbidden')
  }

  // Эффективные статус/словари/скиллы берутся из locked-чтения внутри tx;
  // до tx остаются только resolve + ownership.
  let lockedStatus = existing.status
  await transaction(async (tx) => {
    await takePublishAdvisoryLock(tx, member.id)
    await tx.query('SELECT id FROM tr_opportunities WHERE id = $1 FOR UPDATE', [
      Number(internalId),
    ])
    const lockedRows = await tx.query<JoinedOpportunityRow>(
      `${OPPORTUNITY_LIST_SELECT} WHERE o.id = $1 LIMIT 1`,
      [Number(internalId)],
    )
    const locked = lockedRows[0] ? normalizeOpportunityRow(lockedRows[0]) : existing
    lockedStatus = locked.status

    const nextCompanyId = input.companyId ?? resolveRelationId(locked.company)!
    const nextRoleId =
      input.roleId !== undefined ? input.roleId : resolveRelationId(locked.role)
    const nextGradeId =
      input.gradeId !== undefined ? input.gradeId : resolveRelationId(locked.grade)

    if (input.status === 'published' && lockedStatus !== 'published') {
      await assertPublishedConstraints(member, nextCompanyId, nextRoleId, nextGradeId, tx)
    }

    const validated = validateOpportunityInput({
      title: input.title ?? locked.title,
      referralBonus:
        input.referralBonus !== undefined ? input.referralBonus : locked.referral_bonus,
      interviewNotes:
        input.interviewNotes !== undefined ? input.interviewNotes : locked.interview_notes,
      vacancyUrl: input.vacancyUrl !== undefined ? input.vacancyUrl : locked.vacancy_url,
      skillIds: input.skillIds ?? resolveSkillIds(locked.skills),
    })

    const setClauses: string[] = []
    const setParams: unknown[] = []
    const addSet = (column: string, value: unknown) => {
      setParams.push(value)
      setClauses.push(`${column} = $${setParams.length}`)
    }

    if (input.companyId !== undefined) {
      addSet('company', Number(input.companyId))
    }
    if (input.roleId !== undefined) {
      addSet('role', input.roleId != null ? Number(input.roleId) : null)
    }
    if (input.gradeId !== undefined) {
      addSet('grade', input.gradeId != null ? Number(input.gradeId) : null)
    }
    if (input.locationId !== undefined) {
      addSet('location', input.locationId != null ? Number(input.locationId) : null)
    }
    if (input.workFormatId !== undefined) {
      addSet('work_format', input.workFormatId != null ? Number(input.workFormatId) : null)
    }
    if (input.title !== undefined) {
      addSet('title', validated.title)
    }
    if (input.referralBonus !== undefined) {
      addSet('referral_bonus', validated.referralBonus)
    }
    if (input.interviewNotes !== undefined) {
      addSet('interview_notes', validated.interviewNotes?.trim() ?? '')
    }
    if (input.vacancyUrl !== undefined) {
      addSet('vacancy_url', validated.vacancyUrl)
    }
    if (input.status !== undefined) {
      addSet('status', input.status)
    }

    if (setClauses.length > 0) {
      await tx.query(
        `UPDATE tr_opportunities SET ${setClauses.join(', ')} WHERE id = $${setParams.length + 1}`,
        [...setParams, Number(internalId)],
      )
    }

    if (input.skillIds !== undefined) {
      await tx.query(
        'DELETE FROM tr_opportunities_tr_skills WHERE tr_opportunities_id = $1',
        [Number(internalId)],
      )
      for (const skillId of validated.skillIds) {
        await tx.query(
          'INSERT INTO tr_opportunities_tr_skills (tr_opportunities_id, tr_skills_id) VALUES ($1, $2)',
          [Number(internalId), Number(skillId)],
        )
      }
    }
  })

  const updated = await readOpportunityById(internalId)

  // Анонс — только реальный переход в published, подтверждённый locked-чтением:
  // status-less PATCH не анонсируется никогда.
  if (input.status === 'published' && lockedStatus === 'draft') {
    await announcePublishedOpportunity(
      member,
      input.title ?? existing.title,
      existing.public_id != null ? String(existing.public_id) : publicId,
    )
  }

  return updated
}

export const deleteOpportunity = async (member: TrMember, publicId: string): Promise<void> => {
  if (member.role === 'candidate') {
    throw new Error('Only referrers can delete opportunities')
  }

  const internalId = await resolveOpportunityInternalId(publicId)
  const existing = await readOpportunityById(internalId)
  if (!sameRelationId(existing.referrer, member.id)) {
    throw new Error('Forbidden')
  }

  const linkedRequests = await query<{ linked: number }>(
    'SELECT 1 AS linked FROM tr_referral_requests WHERE opportunity = $1 LIMIT 1',
    [Number(internalId)],
  )
  if (linkedRequests[0]) {
    throw new PolicyViolationError('Cannot delete opportunity with referral requests')
  }

  try {
    await query('DELETE FROM tr_opportunities WHERE id = $1', [Number(internalId)])
  } catch (error) {
    // гонка с новой заявкой: FK tr_referral_requests.opportunity срабатывает
    // между pre-check и DELETE — тот же гард, то же сообщение
    if (isForeignKeyViolation(error)) {
      throw new PolicyViolationError('Cannot delete opportunity with referral requests')
    }
    throw error
  }
}

export { PolicyViolationError }
