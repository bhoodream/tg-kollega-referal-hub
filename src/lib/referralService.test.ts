import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isUuid } from './publicIdGeneration'
import type { TrMember } from './types'

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
  transaction: vi.fn(),
}))

vi.mock('./telegramBotApi', () => ({
  sendTelegramMessage: vi.fn(),
}))

const { hubConfigMock } = vi.hoisted(() => ({
  hubConfigMock: {
    features: { feedback: true, announcements: true },
    telegram: { chatId: -100500, miniappUrl: 'https://t.me/bot/app' },
    policies: {
      content: {
        feedbackText: 2000,
      },
    },
  },
}))

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => hubConfigMock),
}))

vi.mock('./profileService', () => ({
  getProfileForMember: vi.fn(),
}))

vi.mock('./quotaService', () => ({
  assertReferralRequestQuotas: vi.fn(),
}))

import { query } from './db'
import { MAX_LIST_FETCH } from './listPagination'
import { PolicyViolationError } from './hubPolicies'
import { getProfileForMember } from './profileService'
import { assertReferralRequestQuotas } from './quotaService'
import { sendTelegramMessage } from './telegramBotApi'
import {
  createReferralFeedback,
  createReferralRequest,
  deleteReferralFeedback,
  getReferralFeedback,
  getReferralRequestForMember,
  listAllReferralRequests,
  listEligibleFeedbackRequests,
  listLatestRequestStatusByOpportunityForCandidate,
  listReferralFeedback,
  listReferralRequests,
  updateReferralFeedback,
  updateReferralRequestStatus,
} from './referralService'

const referrer: TrMember = {
  id: '1',
  public_id: 'member-pub-1',
  telegram_id: 100,
  display_name: 'Referrer',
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

const ISO = '2024-01-01T00:00:00.000Z'

/** Row of the joined opportunity SELECT in opportunityService (node-pg shape). */
const joinedOpportunityRow = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 10,
  public_id: 'opp-pub-10',
  title: 'Backend',
  status: 'published',
  referral_bonus: null,
  interview_notes: '',
  vacancy_url: null,
  date_created: ISO,
  date_updated: ISO,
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

/** Row of the statusNotifyFields SELECT: request scalars + notify columns. */
const notifyRowFixture = (
  status: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> => ({
  id: 7,
  public_id: 'req-pub-7',
  opportunity: 10,
  candidate: 3,
  profile: 5,
  message: '',
  status,
  completed_at: null,
  date_created: ISO,
  date_updated: ISO,
  opp_title: 'Backend',
  ref_id: 1,
  ref_telegram_id: 100,
  ref_display_name: 'Referrer',
  cand_id: 3,
  cand_telegram_id: 300,
  cand_display_name: 'Candidate',
  ...overrides,
})

/** Flat tr_referral_requests row as INSERT/UPDATE RETURNING gives it. */
const flatRequestRow = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 8,
  public_id: 'req-pub-8',
  opportunity: 10,
  candidate: 3,
  profile: 5,
  message: '',
  status: 'new',
  completed_at: null,
  date_created: ISO,
  date_updated: ISO,
  ...overrides,
})

/** Full member-row prefix fixture (tr_members columns) under a select prefix. */
const memberRowPrefixFixture = (
  prefix: string,
  values: { id: number; publicId: string; telegramId: number; displayName: string; role: string; username?: string | null },
): Record<string, unknown> => ({
  [`${prefix}id`]: values.id,
  [`${prefix}public_id`]: values.publicId,
  [`${prefix}telegram_id`]: values.telegramId,
  [`${prefix}telegram_username`]: values.username ?? null,
  [`${prefix}display_name`]: values.displayName,
  [`${prefix}role`]: values.role,
  [`${prefix}role_changed_at`]: null,
  [`${prefix}is_active`]: true,
  [`${prefix}photo_url`]: null,
  [`${prefix}date_created`]: ISO,
  [`${prefix}date_updated`]: ISO,
})

/** Row of the requestFields joined SELECT (node-pg shape). */
const requestListRow = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 7,
  public_id: 'req-pub-7',
  message: 'Хочу реф',
  status: 'new',
  completed_at: null,
  date_created: ISO,
  date_updated: ISO,
  // opportunity card (as in Task 5)
  opp_id: 10,
  opp_public_id: 'opp-pub-10',
  opp_title: 'Backend',
  opp_status: 'published',
  opp_referral_bonus: null,
  opp_interview_notes: '',
  opp_vacancy_url: null,
  opp_date_created: ISO,
  opp_date_updated: ISO,
  opp_company_id: 1,
  opp_company_name: 'Acme',
  opp_company_slug: 'acme',
  opp_company_status: 'published',
  opp_company_sort: 0,
  opp_role_id: null,
  opp_role_name: null,
  opp_role_slug: null,
  opp_role_status: null,
  opp_role_sort: null,
  opp_grade_id: null,
  opp_grade_name: null,
  opp_grade_slug: null,
  opp_grade_status: null,
  opp_grade_sort: null,
  opp_location_id: null,
  opp_location_name: null,
  opp_location_slug: null,
  opp_location_status: null,
  opp_location_sort: null,
  opp_work_format_id: null,
  opp_work_format_name: null,
  opp_work_format_slug: null,
  opp_work_format_status: null,
  opp_work_format_sort: null,
  ...memberRowPrefixFixture('opp_referrer_', {
    id: 1,
    publicId: 'member-pub-1',
    telegramId: 100,
    displayName: 'Referrer',
    role: 'referrer',
    username: 'ref',
  }),
  opp_skills: [],
  // candidate — full member row
  ...memberRowPrefixFixture('cand_', {
    id: 3,
    publicId: 'member-pub-3',
    telegramId: 300,
    displayName: 'Candidate',
    role: 'candidate',
  }),
  // profile — dictionaries + skills + member row
  prof_id: 5,
  prof_headline: 'Frontend',
  prof_experience_years: 3,
  prof_cv_url: null,
  prof_profile_url: 'https://example.com/cv',
  prof_is_anonymous: false,
  prof_search_status: 'hired',
  prof_company_id: 2,
  prof_company_name: 'Beta',
  prof_role_id: null,
  prof_role_name: null,
  prof_grade_id: null,
  prof_grade_name: null,
  prof_location_id: null,
  prof_location_name: null,
  prof_work_format_id: null,
  prof_work_format_name: null,
  prof_skills: [{ tr_skills_id: { id: 9, name: 'Go' } }],
  ...memberRowPrefixFixture('prof_member_', {
    id: 3,
    publicId: 'member-pub-3',
    telegramId: 300,
    displayName: 'Candidate',
    role: 'candidate',
  }),
  ...overrides,
})

const expectedMember = (
  member: { id: string; publicId: string; telegramId: number; displayName: string; role: string; username?: string | null },
): TrMember =>
  ({
    id: member.id,
    public_id: member.publicId,
    telegram_id: member.telegramId,
    telegram_username: member.username ?? null,
    display_name: member.displayName,
    role: member.role,
    role_changed_at: null,
    is_active: true,
    photo_url: null,
    date_created: ISO,
    date_updated: ISO,
  }) as TrMember

const expectedCandidateRow = expectedMember({
  id: '3',
  publicId: 'member-pub-3',
  telegramId: 300,
  displayName: 'Candidate',
  role: 'candidate',
})

const expectedReferrerRow = expectedMember({
  id: '1',
  publicId: 'member-pub-1',
  telegramId: 100,
  displayName: 'Referrer',
  role: 'referrer',
  username: 'ref',
})

const expectedOpportunityCard = {
  id: '10',
  public_id: 'opp-pub-10',
  title: 'Backend',
  status: 'published',
  referral_bonus: null,
  interview_notes: '',
  vacancy_url: null,
  date_created: ISO,
  date_updated: ISO,
  company: { id: '1', name: 'Acme', slug: 'acme', status: 'published', sort: 0 },
  role: null,
  grade: null,
  location: null,
  work_format: null,
  referrer: expectedReferrerRow,
  skills: [],
}

const expectedProfile = {
  id: '5',
  member: expectedCandidateRow,
  headline: 'Frontend',
  company: { id: '2', name: 'Beta' },
  role: null,
  grade: null,
  location: null,
  work_format: null,
  skills: [{ tr_skills_id: { id: '9', name: 'Go' } }],
  experience_years: 3,
  cv_url: null,
  profile_url: 'https://example.com/cv',
  is_anonymous: false,
  search_status: 'hired',
}

const expectedJoinedRequest = {
  id: '7',
  public_id: 'req-pub-7',
  message: 'Хочу реф',
  status: 'new',
  completed_at: null,
  date_created: ISO,
  date_updated: ISO,
  opportunity: expectedOpportunityCard,
  candidate: expectedCandidateRow,
  profile: expectedProfile,
}

/** Flat tr_referral_feedback row as INSERT/UPDATE RETURNING gives it. */
const flatFeedbackRow = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 12,
  public_id: 'fb-pub-12',
  request: 7,
  author: 3,
  author_side: 'candidate',
  rating: 5,
  text: 'Great',
  would_recommend: true,
  date_created: ISO,
  date_updated: ISO,
  ...overrides,
})

/** Row of the feedback detail SELECT (author + request + nested member rows). */
const feedbackDetailRow = (
  overrides: Record<string, unknown> = {},
  options: { stripCompanyColumns?: boolean } = {},
): Record<string, unknown> => {
  const row: Record<string, unknown> = {
    ...flatFeedbackRow({ id: 99, public_id: 'fb-pub-99' }),
    ...memberRowPrefixFixture('author_', {
      id: 3,
      publicId: 'member-pub-3',
      telegramId: 300,
      displayName: 'Candidate',
      role: 'candidate',
    }),
    req_id: 7,
    req_public_id: 'req-pub-7',
    req_opportunity: 10,
    req_candidate: 3,
    req_profile: 5,
    req_message: 'Хочу реф',
    req_status: 'completed',
    req_completed_at: ISO,
    req_date_created: ISO,
    req_date_updated: ISO,
    ...memberRowPrefixFixture('req_cand_', {
      id: 3,
      publicId: 'member-pub-3',
      telegramId: 300,
      displayName: 'Candidate',
      role: 'candidate',
    }),
    req_opp_id: 10,
    req_opp_public_id: 'opp-pub-10',
    req_opp_referrer: 1,
    req_opp_company: 1,
    req_opp_role: null,
    req_opp_grade: null,
    req_opp_title: 'Backend',
    req_opp_location: null,
    req_opp_work_format: null,
    req_opp_referral_bonus: null,
    req_opp_interview_notes: '',
    req_opp_vacancy_url: null,
    req_opp_status: 'published',
    req_opp_date_created: ISO,
    req_opp_date_updated: ISO,
    req_opp_company_id: 1,
    req_opp_company_name: 'Acme',
    req_opp_company_slug: 'acme',
    req_opp_company_status: 'published',
    req_opp_company_sort: 0,
    ...memberRowPrefixFixture('req_opp_referrer_', {
      id: 1,
      publicId: 'member-pub-1',
      telegramId: 100,
      displayName: 'Referrer',
      role: 'referrer',
      username: 'ref',
    }),
    ...overrides,
  }
  if (options.stripCompanyColumns) {
    // Колонок company-словаря в aboutMe-select нет — как у node-pg.
    for (const key of [
      'req_opp_company_id',
      'req_opp_company_name',
      'req_opp_company_slug',
      'req_opp_company_status',
      'req_opp_company_sort',
    ]) {
      row[key] = undefined
    }
  }
  return row
}

const expectedFeedbackDetail = {
  id: '99',
  public_id: 'fb-pub-99',
  request: {
    id: '7',
    public_id: 'req-pub-7',
    opportunity: {
      id: '10',
      public_id: 'opp-pub-10',
      referrer: expectedReferrerRow,
      company: { id: '1', name: 'Acme', slug: 'acme', status: 'published', sort: 0 },
      role: null,
      grade: null,
      title: 'Backend',
      location: null,
      work_format: null,
      referral_bonus: null,
      interview_notes: '',
      vacancy_url: null,
      status: 'published',
      date_created: ISO,
      date_updated: ISO,
    },
    candidate: expectedCandidateRow,
    profile: '5',
    message: 'Хочу реф',
    status: 'completed',
    completed_at: ISO,
    date_created: ISO,
    date_updated: ISO,
  },
  author: expectedCandidateRow,
  author_side: 'candidate',
  rating: 5,
  text: 'Great',
  would_recommend: true,
  date_created: ISO,
  date_updated: ISO,
}

const queueQuery = (...pages: unknown[][]): void => {
  for (const page of pages) {
    vi.mocked(query).mockResolvedValueOnce(page as never)
  }
}

/** Queues the two db.query answers that the real getOpportunity performs. */
const queueGetOpportunity = (overrides: Record<string, unknown> = {}): void => {
  queueQuery([{ id: 10 }], [joinedOpportunityRow(overrides)])
}

const lastQueryCall = (): { text: string; params: unknown[] } => {
  const calls = vi.mocked(query).mock.calls
  const call = calls[calls.length - 1]!
  return { text: String(call[0]), params: (call[1] ?? []) as unknown[] }
}

describe('listLatestRequestStatusByOpportunityForCandidate', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns latest request status per opportunity', async () => {
    queueQuery([
      { status: 'seen', opportunity_public_id: 'opp-pub-10' },
      { status: 'withdrawn', opportunity_public_id: 'opp-pub-10' },
      { status: 'new', opportunity_public_id: 'opp-pub-11' },
    ])

    await expect(listLatestRequestStatusByOpportunityForCandidate('3')).resolves.toEqual({
      'opp-pub-10': 'seen',
      'opp-pub-11': 'new',
    })
  })
})

describe('listAllReferralRequests', () => {
  // Входящие заявки читает только не-candidate: берём роль 'both'.
  const viewer: TrMember = { ...candidate, role: 'both' }

  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns outgoing and incoming requests with the joined shape', async () => {
    queueQuery([requestListRow()], [requestListRow()])

    const result = await listAllReferralRequests(viewer)

    expect(result.outgoing).toEqual([expectedJoinedRequest])
    expect(result.incoming).toEqual([expectedJoinedRequest])
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('r.candidate = $1'),
      ['3', 100],
    )
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('opp.referrer = $1'),
      ['3', 100],
    )
  })

  it('redacts an anonymous candidate profile on incoming requests', async () => {
    queueQuery(
      [requestListRow()],
      [
        requestListRow({
          prof_is_anonymous: true,
          prof_company_id: null,
          prof_company_name: null,
          prof_cv_url: null,
          prof_profile_url: null,
          prof_member_telegram_username: 'leak',
        }),
      ],
    )

    const result = await listAllReferralRequests(viewer)

    const incoming = result.incoming[0] as unknown as {
      candidate: TrMember
      profile: { company: unknown; cv_url: unknown; profile_url: unknown; member: TrMember }
    }
    expect(incoming.candidate.display_name).toBe('Участник')
    expect(incoming.candidate.telegram_username).toBeNull()
    expect(incoming.candidate.photo_url).toBeNull()
    expect(incoming.profile.company).toBeNull()
    expect(incoming.profile.cv_url).toBeNull()
    expect(incoming.profile.profile_url).toBeNull()
    expect(incoming.profile.member.telegram_username).toBeNull()
  })

  it('skips the incoming query for the candidate role', async () => {
    queueQuery([requestListRow()])

    const result = await listAllReferralRequests(candidate)

    expect(result.incoming).toEqual([])
    expect(query).toHaveBeenCalledTimes(1)
    expect(lastQueryCall().text).toContain('r.candidate = $1')
  })
})

describe('listReferralRequests', () => {
  const viewer: TrMember = { ...candidate, role: 'both' }

  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns paginated outgoing and incoming results with totals', async () => {
    queueQuery(
      [requestListRow()], // outgoing items
      [{ count: '1' }], // outgoing count
      [requestListRow({ id: 9, public_id: 'req-pub-9' })], // incoming items
      [{ count: '2' }], // incoming count
    )

    const result = await listReferralRequests(viewer, {
      outgoingPage: 1,
      outgoingPageSize: 10,
      incomingPage: 2,
      incomingPageSize: 10,
    })

    expect(result.outgoing).toEqual({
      items: [expectedJoinedRequest],
      page: 1,
      pageSize: 10,
      total: 1,
    })
    expect(result.incoming).toEqual({
      items: [{ ...expectedJoinedRequest, id: '9', public_id: 'req-pub-9' }],
      page: 2,
      pageSize: 10,
      total: 2,
    })
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('OFFSET $3'),
      ['3', 10, 0],
    )
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('OFFSET $3'),
      ['3', 10, 10],
    )
  })
})

describe('updateReferralRequestStatus', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(sendTelegramMessage).mockReset()
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)
  })

  it('withdraws request without loading opportunity by undefined id', async () => {
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('new')],
      [flatRequestRow({ status: 'withdrawn' })],
    )

    await updateReferralRequestStatus(candidate, 'req-pub-7', 'withdrawn')

    expect(lastQueryCall()).toMatchObject({
      // Предикат гонки связывает pre-read статус ($3), не целевой.
      text: expect.stringContaining('WHERE id = $1 AND status = $3'),
      params: ['7', 'withdrawn', 'new'],
    })
    // Отзыв заявки — не смена решения реферера, DM не уходит.
    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('DMs the candidate when the referrer rejects the request', async () => {
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('new')],
      [flatRequestRow({ status: 'rejected' })],
    )

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'rejected')

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: 300,
      parseMode: 'HTML',
      text: expect.stringContaining('отклонил'),
    })
  })

  it('DMs both sides when the request is completed', async () => {
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('referred')],
      [flatRequestRow({ status: 'completed', completed_at: ISO })],
      [{ member: '1', is_anonymous: false }, { member: 3, is_anonymous: false }],
    )

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    const update = vi
      .mocked(query)
      .mock.calls.map((call) => ({ text: String(call[0]), params: (call[1] ?? []) as unknown[] }))
      .find((call) => call.text.includes('UPDATE tr_referral_requests'))!
    expect(update.text).toContain('completed_at')
    // Предикат гонки связывает pre-read статус ($4), не целевой ($2).
    expect(update.text).toContain('WHERE id = $1 AND status = $4')
    expect(update.params).toEqual(['7', 'completed', expect.any(String), 'referred'])

    const recipients = vi
      .mocked(sendTelegramMessage)
      .mock.calls.filter((call) => call[0].chatId !== hubConfigMock.telegram.chatId)
      .map((call) => call[0].chatId)
    expect(recipients.sort()).toEqual([100, 300])
    const textByChat = Object.fromEntries(
      vi.mocked(sendTelegramMessage).mock.calls.map((call) => [call[0].chatId, call[0].text]),
    )
    expect(textByChat[300]).toContain('Заявка закрыта')
    expect(textByChat[300]).toContain('Оставьте отзыв о реферере')
    expect(textByChat[100]).toContain('Заявка закрыта')
    expect(textByChat[100]).toContain('Оставьте отзыв о кандидате')
  })

  it('links the reject DM to the request card via startapp', async () => {
    const requestId = '22222222-2222-4222-8222-222222222222'
    const opportunityId = '11111111-1111-4111-8111-111111111111'
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('new', { public_id: requestId, opp_public_id: opportunityId })],
      [flatRequestRow({ status: 'rejected', public_id: requestId })],
    )

    await updateReferralRequestStatus(referrer, requestId, 'rejected')

    const text = vi.mocked(sendTelegramMessage).mock.calls[0][0].text
    expect(text).toContain(`<a href="https://t.me/bot?startapp=req_${requestId}">Открыть</a>`)
  })

  it('links both completion DMs to the request card via startapp', async () => {
    const requestId = '22222222-2222-4222-8222-222222222222'
    const opportunityId = '11111111-1111-4111-8111-111111111111'
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('referred', { public_id: requestId, opp_public_id: opportunityId })],
      [flatRequestRow({ status: 'completed', completed_at: ISO, public_id: requestId })],
      [{ member: '1', is_anonymous: false }, { member: 3, is_anonymous: false }],
    )

    await updateReferralRequestStatus(referrer, requestId, 'completed')

    const dmTexts = vi
      .mocked(sendTelegramMessage)
      .mock.calls.filter((call) => call[0].chatId !== hubConfigMock.telegram.chatId)
      .map((call) => call[0].text)
    expect(dmTexts).toHaveLength(2)
    for (const text of dmTexts) {
      expect(text).toContain(`<a href="https://t.me/bot?startapp=req_${requestId}">Открыть</a>`)
    }
  })

  it('rejects an invalid transition with the exact FSM error and skips the update', async () => {
    queueQuery([{ id: 7 }], [notifyRowFixture('new')])

    await expect(
      updateReferralRequestStatus(referrer, 'req-pub-7', 'completed'),
    ).rejects.toThrow('Cannot change request status from new to completed')

    expect(query).toHaveBeenCalledTimes(2)
  })

  it('rejects a foreign member with Forbidden', async () => {
    const outsider: TrMember = { ...candidate, id: '2', telegram_id: 200 }

    queueQuery([{ id: 7 }], [notifyRowFixture('new')])

    await expect(
      updateReferralRequestStatus(outsider, 'req-pub-7', 'seen'),
    ).rejects.toThrow('Forbidden')

    expect(query).toHaveBeenCalledTimes(2)
  })

  it('treats a repeated same-status update as a no-op', async () => {
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('completed', { completed_at: ISO })],
    )

    const result = await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(result.status).toBe('completed')
    // completed_at не перествамплен — возвращена существующая строка.
    expect(result.completed_at).toBe(ISO)
    expect(query).toHaveBeenCalledTimes(2)
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('UPDATE tr_referral_requests'),
      expect.anything(),
    )
    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('throws the FSM error when the transition is stale after a concurrent change', async () => {
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('seen')],
      [], // UPDATE с предикатом по статусу не задел строк: статус уже другой
      [flatRequestRow({ status: 'referred' })],
    )

    await expect(
      updateReferralRequestStatus(referrer, 'req-pub-7', 'rejected'),
    ).rejects.toThrow('Cannot change request status from referred to rejected')

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('returns the re-read row without notifications when the race already applied the status', async () => {
    queueQuery(
      [{ id: 7 }],
      [notifyRowFixture('referred')],
      [], // UPDATE-предикат не задел строк: another actor уже закрыл заявку
      [flatRequestRow({ status: 'completed', completed_at: ISO })],
    )

    const result = await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(result.status).toBe('completed')
    expect(result.completed_at).toBe(ISO)
    expect(query).toHaveBeenCalledTimes(4)
    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_profiles'),
      expect.anything(),
    )
  })

  it('completes a valid transition against a rowcount-emulating UPDATE', async () => {
    // Строка в «БД» реально в status='referred'; UPDATE затрагивает строку
    // только когда связанный в предикате pre-read статус совпал с текущим.
    const dbStatus = 'referred'
    vi.mocked(query).mockImplementation(async (text: string, params?: unknown[]) => {
      const args = (params ?? []) as unknown[]
      if (text.includes('SELECT id FROM tr_referral_requests')) {
        return [{ id: 7 }] as never
      }
      if (text.includes('AS ref_telegram_id')) {
        return [notifyRowFixture(dbStatus)] as never
      }
      if (text.startsWith('UPDATE tr_referral_requests')) {
        const boundPreRead = args[args.length - 1]
        return boundPreRead === dbStatus
          ? ([flatRequestRow({ status: 'completed', completed_at: ISO })] as never)
          : ([] as never)
      }
      if (text.includes('FROM tr_profiles')) {
        return [{ member: '1', is_anonymous: false }, { member: 3, is_anonymous: false }] as never
      }
      return [] as never
    })

    const result = await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    // Валидный переход прошёл end-to-end: строка обновлена, DM обеим сторонам,
    // анонс в общий чат — ровно один.
    expect(result.status).toBe('completed')
    const chatId = hubConfigMock.telegram.chatId
    const dmChatIds = vi
      .mocked(sendTelegramMessage)
      .mock.calls.filter((call) => call[0].chatId !== chatId)
      .map((call) => call[0].chatId)
    expect(dmChatIds.sort()).toEqual([100, 300])
    expect(
      vi.mocked(sendTelegramMessage).mock.calls.filter((call) => call[0].chatId === chatId),
    ).toHaveLength(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_profiles'),
      expect.anything(),
    )
  })
})

describe('updateReferralRequestStatus completion announcement', () => {
  const communityChatId = hubConfigMock.telegram.chatId

  type ProfileRow = { member: string | number; is_anonymous?: boolean | null }

  const defaultProfiles: ProfileRow[] = [
    { member: '1', is_anonymous: false },
    { member: '3', is_anonymous: false },
  ]

  const setupFlow = (options: {
    requestStatus?: string
    recordOverrides?: Record<string, unknown>
    profiles?: ProfileRow[]
    profilesError?: Error
    updateError?: Error
  }): void => {
    vi.mocked(query).mockImplementation(async (text: string) => {
      if (text.includes('FROM tr_profiles')) {
        if (options.profilesError) {
          throw options.profilesError
        }
        return (options.profiles ?? defaultProfiles) as never
      }
      if (text.includes('SELECT id FROM tr_referral_requests')) {
        return [{ id: 7 }] as never
      }
      if (text.includes('AS ref_telegram_id')) {
        return [notifyRowFixture(options.requestStatus ?? 'referred', options.recordOverrides)] as never
      }
      if (text.startsWith('UPDATE tr_referral_requests')) {
        if (options.updateError) {
          throw options.updateError
        }
        return [flatRequestRow({ status: 'completed' })] as never
      }
      return [] as never
    })
  }

  const chatCalls = () =>
    vi.mocked(sendTelegramMessage).mock.calls.filter((call) => call[0].chatId === communityChatId)

  const dmCalls = () =>
    vi.mocked(sendTelegramMessage).mock.calls.filter((call) => call[0].chatId !== communityChatId)

  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(sendTelegramMessage).mockReset()
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)
    hubConfigMock.features.announcements = true
    hubConfigMock.telegram.miniappUrl = 'https://t.me/bot/app'
  })

  it('posts once to the community chat and DMs both sides on completion', async () => {
    setupFlow({ requestStatus: 'referred' })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_profiles WHERE member = ANY'),
      [['1', '3']],
    )
    expect(chatCalls()).toHaveLength(1)
    expect(chatCalls()[0][0]).toEqual({
      chatId: communityChatId,
      text: [
        'Пара состоялась',
        'Возможность: Backend',
        'Реферер: Referrer',
        'Кандидат: Candidate',
        '',
        'Открыть: https://t.me/bot/app',
      ].join('\n'),
    })
    expect(dmCalls()).toHaveLength(2)
  })

  it('omits the link block when the miniapp url is empty', async () => {
    hubConfigMock.telegram.miniappUrl = ''
    setupFlow({ requestStatus: 'referred' })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(chatCalls()[0][0].text).toBe(
      [
        'Пара состоялась',
        'Возможность: Backend',
        'Реферер: Referrer',
        'Кандидат: Candidate',
      ].join('\n'),
    )
  })

  it('stays silent on non-completing transitions', async () => {
    const cases: { from: string; to: string; actor: TrMember }[] = [
      { from: 'new', to: 'seen', actor: referrer },
      { from: 'seen', to: 'referred', actor: referrer },
      { from: 'seen', to: 'rejected', actor: referrer },
      { from: 'new', to: 'withdrawn', actor: candidate },
    ]

    for (const { from, to, actor } of cases) {
      vi.mocked(sendTelegramMessage).mockClear()
      setupFlow({ requestStatus: from })

      await updateReferralRequestStatus(actor, 'req-pub-7', to as never)

      expect(chatCalls()).toHaveLength(0)
      expect(query).not.toHaveBeenCalledWith(
        expect.stringContaining('FROM tr_profiles'),
        expect.anything(),
      )
    }
  })

  it('does not announce, DM or update on a repeated completion', async () => {
    setupFlow({ requestStatus: 'completed', recordOverrides: { completed_at: ISO } })

    const result = await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(result.status).toBe('completed')
    expect(chatCalls()).toHaveLength(0)
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_profiles'),
      expect.anything(),
    )
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('UPDATE tr_referral_requests'),
      expect.anything(),
    )
    expect(dmCalls()).toHaveLength(0)
  })

  it('hides an anonymous party behind the anonymous label', async () => {
    setupFlow({
      requestStatus: 'referred',
      profiles: [
        { member: '1', is_anonymous: false },
        { member: 3, is_anonymous: true },
      ],
    })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(chatCalls()[0][0].text).toContain('Кандидат: Участник (анонимно)')
    expect(chatCalls()[0][0].text).toContain('Реферер: Referrer')
  })

  it('is fail-closed when is_anonymous is undefined or null', async () => {
    setupFlow({
      requestStatus: 'referred',
      profiles: [{ member: '1' }, { member: 3, is_anonymous: null }],
    })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(chatCalls()[0][0].text).toContain('Реферер: Участник (анонимно)')
    expect(chatCalls()[0][0].text).toContain('Кандидат: Участник (анонимно)')
  })

  it('uses plain display names when the profiles were not found', async () => {
    setupFlow({ requestStatus: 'referred', profiles: [] })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(chatCalls()[0][0].text).toContain('Реферер: Referrer')
    expect(chatCalls()[0][0].text).toContain('Кандидат: Candidate')
  })

  it('normalizes blank names and titles', async () => {
    setupFlow({
      requestStatus: 'referred',
      recordOverrides: {
        opp_title: '\r\n',
        ref_display_name: '\r\n',
        cand_display_name: '',
      },
    })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    // Сравниваем пост целиком: toContain('Реферер: Участник') прошёл бы и для
    // «Участник (анонимно)», и для пустой строки, уехавшей в чат.
    expect(chatCalls()[0][0].text).toBe(
      [
        'Пара состоялась',
        'Возможность: Возможность',
        'Реферер: Участник',
        'Кандидат: Участник',
        '',
        'Открыть: https://t.me/bot/app',
      ].join('\n'),
    )
  })

  it('collapses line breaks inside names', async () => {
    // Одиночный \n тоже рвёт строку поста, поэтому проверяем и CRLF, и LF.
    const cases = [
      { raw: 'Ref\r\n\rrer', expected: 'Ref rer' },
      { raw: 'Ref\nner', expected: 'Ref ner' },
    ]

    for (const { raw, expected } of cases) {
      setupFlow({
        requestStatus: 'referred',
        recordOverrides: { ref_display_name: raw },
      })

      await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

      const text = chatCalls().at(-1)![0].text
      expect(text).toContain(`Реферер: ${expected}`)
      // Метка тоже не должна уехать в чат с переводом строки внутри.
      expect(text).not.toContain('\r')
      expect(text.split('\n')).toHaveLength(6)
    }
  })

  it('announces even when both sides have no telegram_id', async () => {
    setupFlow({
      requestStatus: 'referred',
      recordOverrides: { ref_telegram_id: null, cand_telegram_id: null },
    })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(dmCalls()).toHaveLength(0)
    expect(chatCalls()).toHaveLength(1)
  })

  it('skips the announce and the profile request when the flag is off', async () => {
    hubConfigMock.features.announcements = false
    setupFlow({ requestStatus: 'referred' })

    await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(chatCalls()).toHaveLength(0)
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_profiles'),
      expect.anything(),
    )
    expect(dmCalls()).toHaveLength(2)
  })

  it('does not announce when the status update throws', async () => {
    setupFlow({ requestStatus: 'referred', updateError: new Error('db down') })

    await expect(
      updateReferralRequestStatus(referrer, 'req-pub-7', 'completed'),
    ).rejects.toThrow('db down')

    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_profiles'),
      expect.anything(),
    )
  })

  it('logs and swallows a failing profile request after the DMs were sent', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    setupFlow({ requestStatus: 'referred', profilesError: new Error('db down') })

    const result = await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(result.status).toBe('completed')
    expect(chatCalls()).toHaveLength(0)
    expect(dmCalls()).toHaveLength(2)
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[hub-announce]'),
      expect.anything(),
    )
    errorSpy.mockRestore()
  })

  it('announces after the DMs and keeps them when the announce fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(sendTelegramMessage).mockImplementation(async ({ chatId }) => {
      if (chatId === communityChatId) {
        throw new Error('telegram down')
      }
      return undefined
    })
    setupFlow({ requestStatus: 'referred' })

    const result = await updateReferralRequestStatus(referrer, 'req-pub-7', 'completed')

    expect(result.status).toBe('completed')
    expect(dmCalls()).toHaveLength(2)
    const order = vi.mocked(sendTelegramMessage).mock.calls.map((call) => call[0].chatId)
    expect(order).toEqual([300, 100, communityChatId])
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[hub-announce]'),
      expect.anything(),
    )
    errorSpy.mockRestore()
  })
})

describe('createReferralRequest', () => {
  const profile = {
    id: '5',
    member: candidate.id,
    headline: 'Frontend',
  }

  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(sendTelegramMessage).mockReset()
    vi.mocked(getProfileForMember).mockReset()
    vi.mocked(assertReferralRequestQuotas).mockReset()
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)
    vi.mocked(getProfileForMember).mockResolvedValue(profile as never)
    vi.mocked(assertReferralRequestQuotas).mockResolvedValue(undefined)
  })

  /** Queues the happy-path answers after the getOpportunity pair. */
  const queueCreateFlow = (
    options: {
      opportunity?: Record<string, unknown>
      activeExisting?: unknown[]
      previousInactive?: unknown[]
      insertRow?: unknown[]
      referrer?: unknown[]
      insertError?: unknown
    } = {},
  ): void => {
    queueGetOpportunity(options.opportunity)
    queueQuery(
      options.activeExisting ?? [],
      options.previousInactive ?? [],
      options.insertRow ?? [flatRequestRow()],
    )
    if (options.insertError) {
      vi.mocked(query).mockRejectedValueOnce(options.insertError as never)
    }
    queueQuery(options.referrer ?? [{ telegram_id: 100, display_name: 'Referrer' }])
  }

  it('sends the first request with a trimmed message and a generated public id', async () => {
    queueCreateFlow()

    await createReferralRequest(candidate, 'opp-pub-10', '  Хочу реф  ')

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    const text = vi.mocked(sendTelegramMessage).mock.calls[0][0].text
    expect(text).toContain('Новая заявка «Хочу реф»')
    expect(text).not.toContain('Повторная заявка')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO tr_referral_requests'),
      [expect.any(String), 10, 3, 5, 'Хочу реф'],
    )
    const insert = vi
      .mocked(query)
      .mock.calls.find(([text]) => String(text).includes('INSERT INTO tr_referral_requests'))
    expect(isUuid(String(insert![1]![0]))).toBe(true)
    expect(query).toHaveBeenCalledWith(
      'SELECT telegram_id, display_name FROM tr_members WHERE id = $1::int LIMIT 1',
      ['1'],
    )
  })

  it('writes an empty message when none is given', async () => {
    queueCreateFlow()

    await createReferralRequest(candidate, 'opp-pub-10')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO tr_referral_requests'),
      [expect.any(String), 10, 3, 5, ''],
    )
  })

  it('marks the DM when the pair already has an inactive request', async () => {
    queueCreateFlow({ previousInactive: [{ id: 7 }] })

    await createReferralRequest(candidate, 'opp-pub-10')

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    const text = vi.mocked(sendTelegramMessage).mock.calls[0][0].text
    expect(text).toContain('Повторная заявка «Хочу реф»')
    expect(text).not.toContain('Новая заявка')
  })

  it('links the referrer DM to the created request via startapp', async () => {
    const requestId = '22222222-2222-4222-8222-222222222222'
    const opportunityId = '11111111-1111-4111-8111-111111111111'
    queueCreateFlow({
      opportunity: { public_id: opportunityId },
      insertRow: [flatRequestRow({ public_id: requestId })],
    })

    await createReferralRequest(candidate, opportunityId, 'Хочу реф')

    const text = vi.mocked(sendTelegramMessage).mock.calls[0][0].text
    expect(text).toContain(`<a href="https://t.me/bot?startapp=req_${requestId}">Открыть</a>`)
  })

  it('skips the DM when the referrer has no telegram_id', async () => {
    queueCreateFlow({ referrer: [{ telegram_id: null, display_name: 'Referrer' }] })

    await createReferralRequest(candidate, 'opp-pub-10')

    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('rejects when an active request already exists', async () => {
    queueCreateFlow({ activeExisting: [{ id: 9 }] })

    await expect(createReferralRequest(candidate, 'opp-pub-10')).rejects.toThrow(
      new PolicyViolationError('Active request already exists'),
    )
    expect(query).not.toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO tr_referral_requests'),
      expect.anything(),
    )
  })

  it('rejects a referral to the member’s own opportunity', async () => {
    queueCreateFlow({ opportunity: { referrer_ref_id: 3 } })

    await expect(createReferralRequest(candidate, 'opp-pub-10')).rejects.toThrow(
      new PolicyViolationError('Cannot request referral for your own opportunity'),
    )
    expect(query).toHaveBeenCalledTimes(2)
  })

  it('rejects a request for an unpublished opportunity', async () => {
    queueCreateFlow({ opportunity: { status: 'draft' } })

    await expect(createReferralRequest(candidate, 'opp-pub-10')).rejects.toThrow(
      new PolicyViolationError('Opportunity is not available'),
    )
  })

  it('rejects when the member has no profile', async () => {
    vi.mocked(getProfileForMember).mockResolvedValueOnce(null as never)

    await expect(createReferralRequest(candidate, 'opp-pub-10')).rejects.toThrow(
      new PolicyViolationError('Create a profile before requesting a referral'),
    )
    expect(query).not.toHaveBeenCalled()
  })

  it('keeps the created request when the referrer notification lookup fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    queueGetOpportunity()
    queueQuery([], [], [flatRequestRow()])
    vi.mocked(query).mockRejectedValueOnce(new Error('db down')) // tr_members lookup

    try {
      const result = await createReferralRequest(candidate, 'opp-pub-10', 'Хочу реф')

      expect(result.status).toBe('new')
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('[referral] referrer notification lookup failed'),
        expect.anything(),
      )
      expect(sendTelegramMessage).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })
})

describe('createReferralFeedback', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  /** Actor row of the requestActorFields SELECT. */
  const actorRow = (status: string): Record<string, unknown> => ({
    ...flatRequestRow({ status }),
    ref_id: 1,
    cand_id: 3,
  })

  it('inserts feedback for the candidate side', async () => {
    queueQuery(
      [{ id: 7 }],
      [actorRow('completed')],
      [],
      [flatFeedbackRow()],
    )

    await createReferralFeedback(candidate, 'req-pub-7', {
      rating: 5,
      text: 'Great',
      wouldRecommend: true,
    })

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO tr_referral_feedback'),
      [expect.any(String), 7, 3, 'candidate', 5, 'Great', true],
    )
  })

  it('rejects an existing feedback before the insert', async () => {
    queueQuery([{ id: 7 }], [actorRow('completed')], [{ id: 12 }])

    await expect(
      createReferralFeedback(candidate, 'req-pub-7', {
        rating: 5,
        text: 'Great',
        wouldRecommend: true,
      }),
    ).rejects.toThrow(new PolicyViolationError('Feedback already submitted', 409))
    expect(query).toHaveBeenCalledTimes(3)
  })

  it('maps a unique-constraint race to the same friendly error', async () => {
    queueQuery([{ id: 7 }], [actorRow('completed')], [])
    vi.mocked(query).mockRejectedValueOnce({ code: '23505' } as never)

    await expect(
      createReferralFeedback(candidate, 'req-pub-7', {
        rating: 5,
        text: 'Great',
        wouldRecommend: true,
      }),
    ).rejects.toThrow(new PolicyViolationError('Feedback already submitted', 409))
  })

  it('rejects an ineligible request status', async () => {
    queueQuery([{ id: 7 }], [actorRow('new')])

    await expect(
      createReferralFeedback(candidate, 'req-pub-7', {
        rating: 5,
        text: 'Great',
        wouldRecommend: true,
      }),
    ).rejects.toThrow(
      new PolicyViolationError('Feedback is not available for this request status', 409),
    )
    expect(query).toHaveBeenCalledTimes(2)
  })

  it('rejects a member who is not a side of the request', async () => {
    const outsider: TrMember = { ...candidate, id: '2' }
    queueQuery([{ id: 7 }], [actorRow('completed')])

    await expect(
      createReferralFeedback(outsider, 'req-pub-7', {
        rating: 5,
        text: 'Great',
        wouldRecommend: true,
      }),
    ).rejects.toThrow('Forbidden')
  })
})

describe('updateReferralFeedback', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('updates feedback owned by the member', async () => {
    queueQuery(
      [{ id: 99 }],
      [flatFeedbackRow({ id: 99, public_id: 'fb-pub-99' })],
      [flatFeedbackRow({ id: 99, public_id: 'fb-pub-99', rating: 5, text: 'Great' })],
    )

    await updateReferralFeedback(candidate, 'fb-pub-99', {
      rating: 5,
      text: 'Great',
      wouldRecommend: true,
    })

    expect(lastQueryCall()).toMatchObject({
      text: expect.stringContaining('UPDATE tr_referral_feedback'),
      params: ['99', 5, 'Great', true],
    })
  })

  it('rejects feedback owned by another member', async () => {
    queueQuery([{ id: 99 }], [])

    await expect(
      updateReferralFeedback(candidate, 'fb-pub-99', {
        rating: 5,
        text: 'Great',
        wouldRecommend: true,
      }),
    ).rejects.toThrow('Feedback not found')
  })
})

describe('deleteReferralFeedback', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('deletes feedback owned by the member', async () => {
    queueQuery([{ id: 99 }], [{ id: 99 }], [])

    await deleteReferralFeedback(candidate, 'fb-pub-99')

    expect(lastQueryCall()).toMatchObject({
      text: expect.stringContaining('DELETE FROM tr_referral_feedback'),
      params: ['99'],
    })
  })

  it('rejects deletion of another member’s feedback', async () => {
    queueQuery([{ id: 99 }], [])

    await expect(deleteReferralFeedback(candidate, 'fb-pub-99')).rejects.toThrow(
      'Feedback not found',
    )
    expect(query).toHaveBeenCalledTimes(2)
  })
})

describe('listReferralFeedback', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns authored and aboutMe feedback with nested shapes and totals', async () => {
    queueQuery(
      [feedbackDetailRow()], // authored items
      [{ count: '1' }], // authored count
      [
        // aboutMe-select не выбирает колонки company-словаря: строка без них.
        feedbackDetailRow(
          {
            id: 100,
            public_id: 'fb-pub-100',
            author: 1,
            author_side: 'referrer',
            author_id: 1,
            author_public_id: 'member-pub-1',
            author_telegram_id: 100,
            author_display_name: 'Referrer',
            author_role: 'referrer',
            author_telegram_username: 'ref',
          },
          { stripCompanyColumns: true },
        ),
      ], // aboutMe items
      [{ count: '1' }], // aboutMe count
    )

    const result = await listReferralFeedback(referrer)

    expect(result.authored).toEqual({
      items: [expectedFeedbackDetail],
      page: 1,
      pageSize: 10,
      total: 1,
    })
    expect(result.aboutMe.items).toHaveLength(1)
    const aboutMe = result.aboutMe.items[0] as unknown as {
      author: TrMember
      request: { opportunity: { company: unknown } }
    }
    expect(aboutMe.author.display_name).toBe('Referrer')
    // aboutMe не разворачивает company возможности — плоский FK.
    expect(aboutMe.request.opportunity.company).toBe('1')
  })

  it('returns empty pages when the feedback feature is disabled', async () => {
    hubConfigMock.features.feedback = false

    const result = await listReferralFeedback(referrer)

    expect(result.authored).toEqual({ items: [], page: 1, pageSize: 10, total: 0 })
    expect(result.aboutMe).toEqual({ items: [], page: 1, pageSize: 10, total: 0 })
    expect(query).not.toHaveBeenCalled()
    hubConfigMock.features.feedback = true
  })
})

describe('getReferralFeedback', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns the joined feedback shape', async () => {
    queueQuery([{ id: 99 }], [feedbackDetailRow()])

    await expect(getReferralFeedback('fb-pub-99')).resolves.toEqual(expectedFeedbackDetail)
  })

  it('returns null for an unknown public id', async () => {
    queueQuery([])

    await expect(getReferralFeedback('fb-unknown')).resolves.toBeNull()
  })

  it('propagates database failures after the id resolved', async () => {
    queueQuery([{ id: 99 }])
    vi.mocked(query).mockRejectedValueOnce(new Error('db down'))

    await expect(getReferralFeedback('fb-pub-99')).rejects.toThrow('db down')
  })
})

const requestCreatedAt = (id: number): string =>
  `2024-01-01T00:00:00.${String(id).padStart(3, '0')}Z`

const exactRequestTimestamp = (row: Record<string, unknown>): string =>
  String(row.date_created_text ?? row.date_created)

const pgTimestamptzToDate = (value: unknown): Date => {
  if (value instanceof Date) {
    return value
  }
  const text = String(value)
  const millisecondText = text.replace(/(\.\d{3})\d+/, '$1')
  const isoText = millisecondText.includes('T')
    ? millisecondText
    : millisecondText.replace(' ', 'T').replace(/\+00(?::00)?$/, 'Z')
  return new Date(isoText)
}

const asPgReferralRequestRow = (row: Record<string, unknown>): Record<string, unknown> => {
  const exact = exactRequestTimestamp(row)
  return {
    ...row,
    date_created: pgTimestamptzToDate(exact),
    date_created_text: exact,
  }
}

const compareRequestKeys = (
  leftDate: string,
  leftId: unknown,
  rightDate: string,
  rightId: unknown,
): number => {
  if (leftDate !== rightDate) {
    return leftDate < rightDate ? -1 : 1
  }
  return Number(leftId) - Number(rightId)
}

const compareRequestsNewestFirst = (
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): number =>
  compareRequestKeys(
    exactRequestTimestamp(right),
    right.id,
    exactRequestTimestamp(left),
    left.id,
  )

const normalizeTimestampText = (value: string): string => {
  const withT = value.includes('T') ? value : value.replace(' ', 'T')
  const utc = withT.replace(/\+00(?::00)?$/, 'Z')
  const match = utc.match(/^(.*T\d{2}:\d{2}:\d{2})(?:\.(\d+))?Z?$/)
  if (!match) {
    return utc
  }
  const fraction = (match[2] ?? '').padEnd(6, '0').slice(0, 6)
  return `${match[1]}.${fraction}Z`
}

const boundTimestampText = (dateCreated: unknown): string => {
  if (dateCreated instanceof Date) {
    return normalizeTimestampText(dateCreated.toISOString())
  }
  return normalizeTimestampText(String(dateCreated))
}

const isRequestKeyAtMost = (
  row: Record<string, unknown>,
  dateCreated: unknown,
  id: unknown,
): boolean =>
  compareRequestKeys(
    normalizeTimestampText(exactRequestTimestamp(row)),
    row.id,
    boundTimestampText(dateCreated),
    id,
  ) <= 0

const isRequestKeyBefore = (
  row: Record<string, unknown>,
  dateCreated: unknown,
  id: unknown,
): boolean =>
  compareRequestKeys(
    normalizeTimestampText(exactRequestTimestamp(row)),
    row.id,
    boundTimestampText(dateCreated),
    id,
  ) < 0

const isReferralRequestSnapshotSql = (sql: string): boolean =>
  sql.includes('LIMIT 1') &&
  sql.includes('r.date_created') &&
  sql.includes('r.id') &&
  !sql.includes('r.public_id')

const pageReferralRequestRows = (
  rows: Record<string, unknown>[],
  sql: string,
  params: unknown[] | undefined,
): Record<string, unknown>[] => {
  const sorted = [...rows].sort(compareRequestsNewestFirst)
  if (isReferralRequestSnapshotSql(sql)) {
    return sorted.slice(0, 1).map((row) => {
      const exact = exactRequestTimestamp(row)
      return {
        date_created: pgTimestamptzToDate(exact),
        date_created_text: exact,
        id: row.id,
      }
    })
  }

  const limit = Number(params?.[sql.includes('OFFSET') ? 1 : params.length - 1] ?? sorted.length)
  if (sql.includes('OFFSET')) {
    const offset = Number(params?.[2] ?? 0)
    return sorted.slice(offset, offset + limit).map((row) => asPgReferralRequestRow(row))
  }

  const snapshotDate = params?.[1]
  const snapshotId = params?.[2]
  const hasSnapshotBound = sql.includes('(r.date_created, r.id) <=')
  const hasCursor = sql.includes('< ($4')
  const cursorDate = params?.[3]
  const cursorId = params?.[4]
  return sorted
    .filter((row) => !hasSnapshotBound || isRequestKeyAtMost(row, snapshotDate, snapshotId))
    .filter((row) => !hasCursor || isRequestKeyBefore(row, cursorDate, cursorId))
    .slice(0, limit)
    .map((row) => asPgReferralRequestRow(row))
}

const pageFeedbackRows = (
  rows: Array<{ id: number; request: number }>,
  sql: string,
  params: unknown[] | undefined,
): Array<{ id: number; request: number }> => {
  const sorted = [...rows].sort((left, right) => left.id - right.id)
  if (sql.includes('ORDER BY id DESC') && sql.includes('LIMIT 1')) {
    const newest = [...rows].sort((left, right) => right.id - left.id)[0]
    return newest ? [{ id: newest.id, request: newest.request }] : []
  }

  const limit = Number(params?.[sql.includes('OFFSET') ? 1 : 3] ?? sorted.length)
  if (sql.includes('OFFSET')) {
    const offset = Number(params?.[2] ?? 0)
    return sorted.slice(offset, offset + limit)
  }

  const hasSnapshotBound = sql.includes('id <=')
  const snapshotId = Number(params?.[1] ?? 0)
  const cursorId = Number(params?.[hasSnapshotBound ? 2 : 1] ?? 0)
  return sorted
    .filter((row) => (!hasSnapshotBound || row.id <= snapshotId) && row.id > cursorId)
    .slice(0, limit)
}

describe('listEligibleFeedbackRequests', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('excludes requests that already have authored feedback', async () => {
    const reviewedRow = requestListRow({ id: 8, status: 'referred' })
    const eligibleRow = requestListRow({ id: 9, status: 'completed' })

    vi.mocked(query).mockImplementation(async (text: string, params?: unknown[]) => {
      if (text.includes('FROM tr_referral_feedback')) {
        return pageFeedbackRows([{ id: 8, request: 8 }], text, params) as never
      }
      if (text.includes('r.candidate = $1')) {
        return [] as never
      }
      if (text.includes('opp.referrer = $1')) {
        return pageReferralRequestRows([reviewedRow, eligibleRow], text, params) as never
      }
      return [] as never
    })

    const result = await listEligibleFeedbackRequests(referrer)

    expect(result).toEqual([{ ...expectedJoinedRequest, id: '9', status: 'completed' }])
  })

  it('includes eligible feedback beyond the first 100 requests in a direction', async () => {
    const recentIneligible = Array.from({ length: MAX_LIST_FETCH }, (_, index) => {
      const id = index + 2
      return requestListRow({ id, status: 'new', date_created: requestCreatedAt(id) })
    })
    const olderEligible = requestListRow({
      id: 1,
      status: 'completed',
      date_created: requestCreatedAt(1),
    })
    const incomingRows = [...recentIneligible, olderEligible]
    const incomingPageCalls: Array<{ sql: string; params: unknown[] | undefined }> = []

    vi.mocked(query).mockImplementation(async (text: string, params?: unknown[]) => {
      if (text.includes('FROM tr_referral_feedback')) {
        return [] as never
      }
      if (text.includes('r.candidate = $1')) {
        return [] as never
      }
      if (text.includes('opp.referrer = $1')) {
        if (!isReferralRequestSnapshotSql(text)) {
          incomingPageCalls.push({ sql: text, params })
        }
        return pageReferralRequestRows(incomingRows, text, params) as never
      }
      return [] as never
    })

    const result = await listEligibleFeedbackRequests(referrer)

    expect(result.map((request) => request.id)).toEqual(['1'])
    expect(incomingPageCalls).toHaveLength(2)
    expect(incomingPageCalls[0]?.sql).toContain('(r.date_created, r.id) <= ($2::timestamptz, $3)')
    expect(incomingPageCalls[0]?.sql).not.toContain('OFFSET')
    expect(incomingPageCalls[0]?.params).toEqual([
      referrer.id,
      requestCreatedAt(101),
      101,
      MAX_LIST_FETCH,
    ])
    expect(incomingPageCalls[1]?.sql).toContain('(r.date_created, r.id) < ($4::timestamptz, $5)')
    expect(incomingPageCalls[1]?.sql).not.toContain('OFFSET')
    expect(incomingPageCalls[1]?.params).toEqual([
      referrer.id,
      requestCreatedAt(101),
      101,
      requestCreatedAt(2),
      2,
      MAX_LIST_FETCH,
    ])
  })

  it('does not duplicate an eligible request when a newer row is inserted between pages', async () => {
    const incomingRows = [
      requestListRow({
        id: 1,
        status: 'completed',
        date_created: requestCreatedAt(1),
      }),
      requestListRow({
        id: 2,
        status: 'completed',
        date_created: requestCreatedAt(2),
      }),
      ...Array.from({ length: MAX_LIST_FETCH - 1 }, (_, index) => {
        const id = index + 3
        return requestListRow({ id, status: 'new', date_created: requestCreatedAt(id) })
      }),
    ]
    let incomingPagesRead = 0

    vi.mocked(query).mockImplementation(async (text: string, params?: unknown[]) => {
      if (text.includes('FROM tr_referral_feedback')) {
        return [] as never
      }
      if (text.includes('r.candidate = $1')) {
        return [] as never
      }
      if (text.includes('opp.referrer = $1')) {
        const page = pageReferralRequestRows(incomingRows, text, params)
        if (!isReferralRequestSnapshotSql(text)) {
          incomingPagesRead += 1
          if (incomingPagesRead === 1) {
            incomingRows.push(
              requestListRow({
                id: 102,
                status: 'new',
                date_created: requestCreatedAt(102),
              }),
            )
          }
        }
        return page as never
      }
      return [] as never
    })

    const result = await listEligibleFeedbackRequests(referrer)
    const resultIds = result.map((request) => request.id)

    expect(resultIds).toEqual(['2', '1'])
    expect(new Set(resultIds).size).toBe(resultIds.length)
  })

  it('stops paging when new rows keep arriving after the start snapshot', async () => {
    const incomingRows = Array.from({ length: MAX_LIST_FETCH + 1 }, (_, index) => {
      const id = index + 1
      return requestListRow({
        id,
        status: id === 1 ? 'completed' : 'new',
        date_created: requestCreatedAt(id),
      })
    })
    const feedbackRows = Array.from({ length: MAX_LIST_FETCH + 1 }, (_, index) => ({
      id: index + 1,
      request: 10_000 + index,
    }))
    let incomingReads = 0
    let feedbackReads = 0
    const incomingPageSql: string[] = []
    const feedbackPageSql: string[] = []
    const maxReads = 8

    vi.mocked(query).mockImplementation(async (text: string, params?: unknown[]) => {
      if (text.includes('FROM tr_referral_feedback')) {
        if (!(text.includes('ORDER BY id DESC') && text.includes('LIMIT 1'))) {
          feedbackReads += 1
          if (feedbackReads > maxReads) {
            throw new Error('feedback pagination did not terminate')
          }
          feedbackPageSql.push(text)
          feedbackRows.push(
            ...Array.from({ length: MAX_LIST_FETCH }, (_, index) => ({
              id: 1_000 + feedbackReads * MAX_LIST_FETCH + index,
              request: 20_000 + index,
            })),
          )
        }
        return pageFeedbackRows(feedbackRows, text, params) as never
      }
      if (text.includes('r.candidate = $1')) {
        return [] as never
      }
      if (text.includes('opp.referrer = $1')) {
        if (!isReferralRequestSnapshotSql(text)) {
          incomingReads += 1
          if (incomingReads > maxReads) {
            throw new Error('request pagination did not terminate')
          }
          incomingPageSql.push(text)
          incomingRows.push(
            ...Array.from({ length: MAX_LIST_FETCH }, (_, index) =>
              requestListRow({
                id: 200_000 + incomingReads * MAX_LIST_FETCH + index,
                status: 'new',
                date_created: requestCreatedAt(400 + incomingReads),
              }),
            ),
          )
        }
        return pageReferralRequestRows(incomingRows, text, params) as never
      }
      return [] as never
    })

    const result = await listEligibleFeedbackRequests(referrer)

    expect(result.map((request) => request.id)).toEqual(['1'])
    expect(incomingReads).toBeLessThanOrEqual(2)
    expect(feedbackReads).toBeLessThanOrEqual(2)
    expect(incomingPageSql.length).toBeGreaterThan(0)
    expect(feedbackPageSql.length).toBeGreaterThan(0)
    for (const sql of incomingPageSql) {
      expect(sql).toContain('(r.date_created, r.id) <= ($2::timestamptz')
    }
    for (const sql of feedbackPageSql) {
      expect(sql).toContain('id <= $2')
    }
  })

  it('keeps eligible requests whose timestamps have microseconds', async () => {
    const postgresTimestamp = (id: number, micros: string): string => {
      const minutes = Math.floor(id / 60)
      const seconds = id % 60
      return `2026-12-27 12:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${micros}+00`
    }

    const incomingRows = Array.from({ length: MAX_LIST_FETCH + 1 }, (_, index) => {
      const id = index + 1
      const stampId = id === 1 || id === 2 ? 1 : id
      const micros =
        id === MAX_LIST_FETCH + 1
          ? '456789'
          : id === 2
            ? '123800'
            : id === 1
              ? '123200'
              : `${String(id).padStart(3, '0')}111`
      const stamp = postgresTimestamp(stampId, micros)
      return requestListRow({
        id,
        status: 'completed',
        date_created: stamp,
        date_created_text: stamp,
      })
    })

    vi.mocked(query).mockImplementation(async (text: string, params?: unknown[]) => {
      if (text.includes('FROM tr_referral_feedback')) {
        return [] as never
      }
      if (text.includes('r.candidate = $1')) {
        return [] as never
      }
      if (text.includes('opp.referrer = $1')) {
        return pageReferralRequestRows(incomingRows, text, params) as never
      }
      return [] as never
    })

    const result = await listEligibleFeedbackRequests(referrer)

    expect(result.map((request) => request.id)).toEqual(
      Array.from({ length: MAX_LIST_FETCH + 1 }, (_, index) => String(MAX_LIST_FETCH + 1 - index)),
    )
  })
})

describe('getReferralRequestForMember', () => {
  const requestPublicId = '22222222-2222-4222-8222-222222222222'

  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns an outgoing request owned by the current user', async () => {
    queueQuery([requestListRow({ public_id: requestPublicId })])

    const result = await getReferralRequestForMember(candidate, requestPublicId)

    expect(result).toEqual({
      item: { ...expectedJoinedRequest, public_id: requestPublicId },
      direction: 'outgoing',
    })
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('r.public_id = $1'),
      [requestPublicId, '3'],
    )
  })

  it('returns an incoming request for the current referrer', async () => {
    queueQuery([requestListRow({ public_id: requestPublicId })])

    const result = await getReferralRequestForMember(referrer, requestPublicId)

    expect(result).toEqual({
      item: { ...expectedJoinedRequest, public_id: requestPublicId },
      direction: 'incoming',
    })
  })

  it('returns null for a foreign or unknown public id', async () => {
    queueQuery([])

    await expect(getReferralRequestForMember(candidate, requestPublicId)).resolves.toBeNull()
    expect(query).toHaveBeenCalledTimes(1)
  })
})
