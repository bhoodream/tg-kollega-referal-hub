import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
}))
vi.mock('./supportDonationStore', () => ({
  getHubDonationTotals: vi.fn(),
  getMemberDonationTotals: vi.fn(),
}))
vi.mock('./supportConfig', () => ({
  getSupportConfig: vi.fn(() => ({ monthlyGoalStars: 0 })),
}))
import { query } from './db'
import { buildHubParticipantStats, type HubParticipantStats } from './hubParticipantStats'
import { getSupportConfig } from './supportConfig'
import { getHubDonationTotals, getMemberDonationTotals } from './supportDonationStore'
type RemovedDonationRubField =
  'donationsRub' | 'myDonationsRub' | 'monthlyGoalRub' | 'monthlyRubCollected' | 'monthlyRubPercent'
type AssertRubDonationFieldsAbsent =
  Extract<keyof HubParticipantStats, RemovedDonationRubField> extends never ? true : never
const rubDonationFieldsAbsent: AssertRubDonationFieldsAbsent = true
/** Joined profile row as node-pg returns it: int4 ids stay numbers,
 *  skills come as `[{ tr_skills_id: { id, name } }]` (null when empty). */
const joinedProfileRow = {
  id: 1,
  member: 10,
  headline: 'Go dev',
  experience_years: 5,
  cv_url: null,
  profile_url: null,
  is_anonymous: false,
  search_status: 'active',
  company_id: 10,
  company_name: 'Acme',
  role_id: 1,
  role_name: 'Backend',
  grade_id: 1,
  grade_name: 'Senior',
  location_id: 1,
  location_name: 'РФ',
  work_format_id: 1,
  work_format_name: 'Удалённо',
  skills: [{ tr_skills_id: { id: 1, name: 'Go' } }],
}
/** Пин полного SQL readReferrerOpportunities: любое изменение предиката
 *  (включая альтернативу IS NULL) уводит мок в `[]` и роняет кейс. */
const REFERRER_OPPORTUNITIES_SQL = `
  SELECT o.status, company.id AS company_id, company.name AS company_name
  FROM tr_opportunities o
  LEFT JOIN tr_companies company ON company.id = o.company
  WHERE o.referrer IN (
    SELECT id FROM tr_members WHERE is_active = true
  )
`
/** Незавершённый профиль: пустой headline -> не проходит hasMinimumMatchingProfile,
 *  JS-фильтр published должен выбросить его целиком; словари отличные
 *  (Gamma/Frontend/Junior/TS), чтобы сорванный фильтр протёк в статы. */
const incompleteProfileRow = {
  ...joinedProfileRow,
  id: 2,
  member: 11,
  headline: '   ',
  company_id: 30,
  company_name: 'Gamma',
  role_id: 2,
  role_name: 'Frontend',
  grade_id: 2,
  grade_name: 'Junior',
  skills: [{ tr_skills_id: { id: 2, name: 'TS' } }],
}
describe('buildHubParticipantStats', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(getSupportConfig).mockReset()
    vi.mocked(getSupportConfig).mockReturnValue({ monthlyGoalStars: 0 } as ReturnType<
      typeof getSupportConfig
    >)
    vi.mocked(getHubDonationTotals).mockResolvedValue({
      rubTotal: 100,
      starsTotal: 50,
      periodLabel: 'Июль 2026',
    })
    vi.mocked(getMemberDonationTotals).mockResolvedValue({
      rubTotal: 40,
      starsTotal: 0,
      periodLabel: 'Июль 2026',
    })
  })
  it('builds counts and sorted breakdown lists', async () => {
    vi.mocked(query).mockImplementation(async (sql) => {
      if (sql.includes('FROM tr_profiles p')) {
        return [joinedProfileRow, incompleteProfileRow]
      }
      if (sql === REFERRER_OPPORTUNITIES_SQL) {
        return [
          {
            status: 'published',
            company_id: 20,
            company_name: 'Beta Corp',
          },
        ]
      }
      return []
    })
    const stats = await buildHubParticipantStats('member-1')
    expect(query).toHaveBeenCalledWith(REFERRER_OPPORTUNITIES_SQL)
    expect(stats.companiesTotal).toBe(2)
    expect(stats.companiesWithRefs).toBe(1)
    expect(stats.roles).toBe(1)
    expect(stats.skills).toBe(1)
    expect(stats.grades).toBe(1)
    expect(stats.breakdown.companies).toEqual([
      { id: '10', label: 'Acme' },
      { id: '20', label: 'Beta Corp', hint: 'с рефами' },
    ])
    expect(stats.breakdown.roles).toEqual([{ id: '1', label: 'Backend' }])
    expect(stats.breakdown.skills).toEqual([{ id: '1', label: 'Go' }])
    expect(stats.breakdown.grades).toEqual([{ id: '1', label: 'Senior' }])
    expect(stats.donationsStars).toBe(50)
    expect(stats.myDonationsStars).toBe(0)
    expect(stats.monthlyGoalStars).toBe(0)
    expect(stats.monthlyStarsCollected).toBe(50)
    expect(stats.monthlyStarsPercent).toBe(0)
  })
  it('does not count companies from referrers with is_active NULL', async () => {
    vi.mocked(query).mockImplementation(async (sql) => {
      if (typeof sql === 'string' && sql.includes('FROM tr_profiles p')) {
        return [joinedProfileRow]
      }
      if (typeof sql === 'string' && sql.includes('FROM tr_opportunities o')) {
        const rows = [
          {
            status: 'published',
            company_id: 20,
            company_name: 'Beta Corp',
          },
        ]
        if (typeof sql !== 'string' || !sql.includes('is_active = true')) {
          rows.push(
            {
              status: 'published',
              company_id: 99,
              company_name: 'Null Active Co',
            },
            {
              status: 'published',
              company_id: 98,
              company_name: 'Inactive Co',
            },
          )
        }
        return rows
      }
      return []
    })
    const stats = await buildHubParticipantStats('member-1')
    const opportunitySql = vi
      .mocked(query)
      .mock.calls.map(([sql]) => sql)
      .find((sql) => typeof sql === 'string' && sql.includes('FROM tr_opportunities o'))
    expect(opportunitySql).toEqual(expect.stringContaining('is_active = true'))
    expect(opportunitySql).not.toEqual(expect.stringContaining('is_active IS NULL'))
    expect(stats.companiesTotal).toBe(2)
    expect(stats.companiesWithRefs).toBe(1)
    expect(stats.breakdown.companies).toEqual([
      { id: '10', label: 'Acme' },
      { id: '20', label: 'Beta Corp', hint: 'с рефами' },
    ])
  })
  it('reports monthly stars progress when a goal is set', async () => {
    vi.mocked(getSupportConfig).mockReturnValue({ monthlyGoalStars: 250 } as ReturnType<
      typeof getSupportConfig
    >)
    vi.mocked(getHubDonationTotals).mockResolvedValue({
      rubTotal: 999,
      starsTotal: 120,
      periodLabel: 'Июль 2026',
    })
    vi.mocked(query).mockResolvedValue([])
    const stats = await buildHubParticipantStats('member-1')
    expect(stats.monthlyGoalStars).toBe(250)
    expect(stats.monthlyStarsCollected).toBe(120)
    expect(stats.monthlyStarsPercent).toBe(48)
    expect(stats.donationsStars).toBe(120)
  })
  it('keeps the rounded hub stars sum when the monthly goal is unset', async () => {
    vi.mocked(getHubDonationTotals).mockResolvedValue({
      rubTotal: 999,
      starsTotal: 120.4,
      periodLabel: 'Июль 2026',
    })
    vi.mocked(query).mockResolvedValue([])
    const stats = await buildHubParticipantStats('member-1')
    expect(stats.monthlyGoalStars).toBe(0)
    expect(stats.monthlyStarsCollected).toBe(120)
    expect(stats.monthlyStarsPercent).toBe(0)
    expect(stats).not.toHaveProperty('donationsRub')
    expect(stats).not.toHaveProperty('myDonationsRub')
    expect(stats).not.toHaveProperty('monthlyGoalRub')
    expect(stats).not.toHaveProperty('monthlyRubCollected')
    expect(stats).not.toHaveProperty('monthlyRubPercent')
    expect(rubDonationFieldsAbsent).toBe(true)
  })
})
