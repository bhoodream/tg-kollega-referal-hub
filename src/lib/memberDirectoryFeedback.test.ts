import { beforeEach, describe, expect, it, vi } from 'vitest'

const { hubConfigMock } = vi.hoisted(() => ({
  hubConfigMock: { features: { feedback: true } },
}))

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => hubConfigMock),
}))

vi.mock('./db', () => ({
  query: vi.fn(),
}))

import { query } from './db'
import { serializeReferralFeedback } from './serializeClientEntity'
import { countFeedbackAboutMembers, listFeedbackAboutMember } from './memberDirectoryFeedback'
import type { TrMember, TrOpportunity, TrReferralFeedback, TrReferralRequest } from './types'

/** Реальный nested-шейп строк (как сегодня у Directus с развёрнутыми связями). */
type NestedFeedback = TrReferralFeedback & {
  author: TrMember
  request: TrReferralRequest & {
    candidate: TrMember
    opportunity: TrOpportunity & { referrer: TrMember }
  }
}

const memberCols = (source: string, prefix: string): string =>
  [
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
  ]
    .map((column) => `${source}.${column} AS ${prefix}${column}`)
    .join(', ')

const dictCols = (source: string, prefix: string): string =>
  ['id', 'name', 'slug', 'status', 'sort']
    .map((column) => `${source}.${column} AS ${prefix}${column}`)
    .join(', ')

/** Полный исправленный SQL подсчёта: минимальные колонки, алиас opp без дрейфа. */
const EXPECTED_COUNT_SQL = [
  'SELECT',
  '  f.author,',
  '  r.candidate,',
  '  opp.referrer',
  'FROM tr_referral_feedback f',
  'LEFT JOIN tr_referral_requests r ON r.id = f.request',
  'LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity',
  'WHERE r.candidate = ANY($1::int[]) OR opp.referrer = ANY($1::int[])',
].join('\n')

/** Полный исправленный SQL списка: nested-шейп, алиас opp без дрейфа. */
const EXPECTED_LIST_SQL = [
  'SELECT',
  '  f.id,',
  '  f.public_id,',
  '  f.author_side,',
  '  f.rating,',
  '  f.text,',
  '  f.would_recommend,',
  '  f.date_created,',
  '  f.date_updated,',
  `  ${memberCols('fbauthor', 'author_')},`,
  '  r.id AS req_id,',
  '  r.public_id AS req_public_id,',
  '  r.profile AS req_profile,',
  '  r.message AS req_message,',
  '  r.status AS req_status,',
  '  r.completed_at AS req_completed_at,',
  '  r.date_created AS req_date_created,',
  '  r.date_updated AS req_date_updated,',
  `  ${memberCols('rcand', 'req_cand_')},`,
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
  `  ${dictCols('oc', 'req_opp_company_')},`,
  `  ${memberCols('oref', 'req_opp_referrer_')}`,
  'FROM tr_referral_feedback f',
  'LEFT JOIN tr_members fbauthor ON fbauthor.id = f.author',
  'LEFT JOIN tr_referral_requests r ON r.id = f.request',
  'LEFT JOIN tr_members rcand ON rcand.id = r.candidate',
  'LEFT JOIN tr_opportunities opp ON opp.id = r.opportunity',
  'LEFT JOIN tr_companies oc ON oc.id = opp.company',
  'LEFT JOIN tr_members oref ON oref.id = opp.referrer',
  'WHERE (r.candidate = $1::int OR opp.referrer = $1::int) AND f.author <> $1::int ORDER BY f.date_created DESC LIMIT 100',
].join('\n')

/** Плоская SQL-строка nested-SELECT'а: author Anna (3), candidate Boris (2),
 *  opportunity opp-1 c company и referrer Anna (3). */
const feedbackRow = () => ({
  id: 1,
  public_id: 'fb-pub-1',
  author_side: 'referrer',
  rating: 5,
  text: 'Great candidate',
  would_recommend: true,
  date_created: '2026-12-01 10:00:00',
  date_updated: null,
  author_id: 3,
  author_public_id: 'm-pub-3',
  author_telegram_id: 2,
  author_telegram_username: 'anna',
  author_display_name: 'Anna',
  author_role: 'referrer',
  author_role_changed_at: null,
  author_is_active: true,
  author_photo_url: null,
  author_date_created: '2026-01-01 09:00:00',
  author_date_updated: null,
  req_id: 55,
  req_public_id: 'req-pub-1',
  req_candidate: 2,
  req_profile: 9,
  req_message: 'Please refer me',
  req_status: 'completed',
  req_completed_at: '2026-12-02 12:00:00',
  req_date_created: '2026-11-30 08:00:00',
  req_date_updated: null,
  req_cand_id: 2,
  req_cand_public_id: 'm-pub-2',
  req_cand_telegram_id: 1,
  req_cand_telegram_username: 'boris',
  req_cand_display_name: 'Boris',
  req_cand_role: 'candidate',
  req_cand_role_changed_at: null,
  req_cand_is_active: true,
  req_cand_photo_url: null,
  req_cand_date_created: '2026-01-01 09:00:00',
  req_cand_date_updated: null,
  req_opp_id: 101,
  req_opp_public_id: 'opp-pub-1',
  req_opp_company: 5,
  req_opp_role: 6,
  req_opp_grade: null,
  req_opp_title: 'Go Developer',
  req_opp_location: null,
  req_opp_work_format: null,
  req_opp_referral_bonus: null,
  req_opp_interview_notes: null,
  req_opp_vacancy_url: null,
  req_opp_status: 'published',
  req_opp_date_created: '2026-11-20 08:00:00',
  req_opp_date_updated: null,
  req_opp_company_id: 5,
  req_opp_company_name: 'Acme',
  req_opp_company_slug: 'acme',
  req_opp_company_status: 'published',
  req_opp_company_sort: 1,
  req_opp_referrer_id: 3,
  req_opp_referrer_public_id: 'm-pub-3',
  req_opp_referrer_telegram_id: 2,
  req_opp_referrer_telegram_username: 'anna',
  req_opp_referrer_display_name: 'Anna',
  req_opp_referrer_role: 'referrer',
  req_opp_referrer_role_changed_at: null,
  req_opp_referrer_is_active: true,
  req_opp_referrer_photo_url: null,
  req_opp_referrer_date_created: '2026-01-01 09:00:00',
  req_opp_referrer_date_updated: null,
})

describe('memberDirectoryFeedback', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    hubConfigMock.features.feedback = true
  })

  it('counts feedback about both subject sides excluding self-authored reviews', async () => {
    vi.mocked(query).mockResolvedValueOnce([
      { author: 3, candidate: 2, referrer: 3 },
      { author: 2, candidate: 2, referrer: 3 },
    ])

    const counts = await countFeedbackAboutMembers(['2', '3'])

    expect(counts.get('2')).toBe(1)
    expect(counts.get('3')).toBe(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('r.candidate = ANY($1::int[]) OR opp.referrer = ANY($1::int[])'),
      [[2, 3]],
    )
  })

  it('counts with the exact minimal-columns SQL', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ author: 3, candidate: 2, referrer: 3 }])

    const counts = await countFeedbackAboutMembers(['2', '3'])

    expect(query).toHaveBeenCalledTimes(1)
    expect(vi.mocked(query).mock.calls[0]?.[0]).toBe(EXPECTED_COUNT_SQL)
    expect(counts.get('2')).toBe(1)
    expect(counts.get('3')).toBe(0)
  })

  it('returns zero counts without querying when feedback feature is off', async () => {
    hubConfigMock.features.feedback = false

    const counts = await countFeedbackAboutMembers(['2', '3'])

    expect(counts.get('2')).toBe(0)
    expect(counts.get('3')).toBe(0)
    expect(query).not.toHaveBeenCalled()
  })

  it('lists feedback about a member ordered by date with the author excluded', async () => {
    vi.mocked(query).mockResolvedValueOnce([feedbackRow()])

    const items = await listFeedbackAboutMember('2')

    expect(query).toHaveBeenCalledWith(expect.stringContaining('f.author <> $1::int'), [2])
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('(r.candidate = $1::int OR opp.referrer = $1::int)'),
      [2],
    )
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY f.date_created DESC LIMIT'),
      [2],
    )
    expect(items).toHaveLength(1)
    expect(items[0]?.id).toBe('1')
  })

  it('lists with the exact corrected SQL', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await listFeedbackAboutMember('2')

    expect(query).toHaveBeenCalledTimes(1)
    expect(vi.mocked(query).mock.calls[0]?.[0]).toBe(EXPECTED_LIST_SQL)
  })

  it('keeps the nested shape serializable as today', async () => {
    vi.mocked(query).mockResolvedValueOnce([feedbackRow()])

    const items = await listFeedbackAboutMember('2')

    const item = items[0] as NestedFeedback
    expect(item.author.id).toBe('3')
    expect(item.author.display_name).toBe('Anna')
    expect(item.request.candidate.id).toBe('2')
    expect(item.request.opportunity.company).toEqual({
      id: '5',
      name: 'Acme',
      slug: 'acme',
      status: 'published',
      sort: 1,
    })
    expect(item.request.opportunity.referrer.id).toBe('3')

    const serialized = serializeReferralFeedback(item) as NestedFeedback
    expect(serialized.id).toBe('fb-pub-1')
    expect(serialized.author.id).toBe('m-pub-3')
    expect(serialized.request.id).toBe('req-pub-1')
    expect(serialized.request.candidate.id).toBe('m-pub-2')
    expect(serialized.request.opportunity.id).toBe('opp-pub-1')
    expect(serialized.request.opportunity.referrer.id).toBe('m-pub-3')
  })
})
