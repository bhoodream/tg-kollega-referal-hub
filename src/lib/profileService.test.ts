import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
  transaction: vi.fn(),
}))

const hubState = vi.hoisted(() => ({ anonymousProfiles: true }))

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => ({
    features: { anonymousProfiles: hubState.anonymousProfiles },
    policies: {
      content: {
        headline: 200,
        url: 2048,
        skillsCount: 15,
        experienceYearsMax: 50,
      },
    },
    allowedCvHosts: ['example.com', 'cdn.example.com'],
  })),
}))

import { query, transaction, type Transaction } from './db'
import { PolicyViolationError } from './hubPolicies'
import { getProfileForMember, upsertProfile } from './profileService'
import type { TrMember } from './types'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const member: TrMember = {
  id: '2',
  telegram_id: 200,
  display_name: 'Candidate',
  role: 'candidate',
  is_active: true,
}

/** Row exactly as the JOINed SQL returns it: int4 ids as numbers, `skills` json as array. */
const joinedRow = {
  id: 5,
  headline: 'Backend engineer',
  member: 2,
  experience_years: 4,
  cv_url: 'https://example.com/cv',
  profile_url: null,
  is_anonymous: false,
  search_status: 'hired',
  company_id: 7,
  company_name: 'Acme',
  role_id: 1,
  role_name: 'Backend',
  grade_id: 2,
  grade_name: 'Middle',
  location_id: 3,
  location_name: 'Москва',
  work_format_id: 4,
  work_format_name: 'Удалённо',
  skills: [
    { tr_skills_id: { id: 30, name: 'React' } },
    { tr_skills_id: { id: 31, name: 'Node.js' } },
  ],
}

/** Transaction double: records every statement, SELECTs answer from `selectRows`,
 *  RETURNING answers `returningId`. */
const startTransaction = (
  selectRows: Record<string, unknown>[] = [],
  returningId: number | string = joinedRow.id,
) => {
  const queries: Array<{ text: string; params?: unknown[] }> = []
  vi.mocked(transaction).mockImplementationOnce(async (work) =>
    work({
      query: async (text: string, params?: unknown[]) => {
        queries.push({ text, params })
        if (/^\s*select/i.test(text)) {
          return selectRows.splice(0)
        }
        return [{ id: returningId }]
      },
    } as unknown as Transaction),
  )
  return queries
}

const findQueries = (
  queries: Array<{ text: string; params?: unknown[] }>,
  fragment: string,
) => queries.filter((entry) => entry.text.includes(fragment))

/** The exact joined SELECT the service must run: all five dictionary LEFT JOINs,
 *  the skills junction via LATERAL, no `public_id` among the selected columns. */
const expectedProfileSelect = `
  SELECT
    p.id,
    p.headline,
    p.member,
    p.experience_years,
    p.cv_url,
    p.profile_url,
    p.is_anonymous,
    p.search_status,
    company.id AS company_id,
    company.name AS company_name,
    "role".id AS role_id,
    "role".name AS role_name,
    grade.id AS grade_id,
    grade.name AS grade_name,
    location.id AS location_id,
    location.name AS location_name,
    work_format.id AS work_format_id,
    work_format.name AS work_format_name,
    profile_skills.skills AS skills
  FROM tr_profiles p
  LEFT JOIN tr_companies company ON company.id = p.company
  LEFT JOIN tr_roles "role" ON "role".id = p.role
  LEFT JOIN tr_grades grade ON grade.id = p.grade
  LEFT JOIN tr_locations location ON location.id = p.location
  LEFT JOIN tr_work_formats work_format ON work_format.id = p.work_format
  LEFT JOIN LATERAL (
    SELECT json_agg(
             json_build_object('tr_skills_id', json_build_object('id', s.id, 'name', s.name))
           ) FILTER (WHERE s.id IS NOT NULL) AS skills
      FROM tr_profiles_tr_skills pts
      JOIN tr_skills s ON s.id = pts.tr_skills_id
     WHERE pts.tr_profiles_id = p.id
  ) profile_skills ON TRUE
`

const expectedByMemberSql = `${expectedProfileSelect} WHERE p.member = $1::int LIMIT 1`
const expectedByIdSql = `${expectedProfileSelect} WHERE p.id = $1::int LIMIT 1`

describe('getProfileForMember', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns the stored profile including cv_url', async () => {
    vi.mocked(query).mockResolvedValueOnce([joinedRow])

    await expect(getProfileForMember(member.id)).resolves.toEqual(
      expect.objectContaining({
        id: String(joinedRow.id),
        cv_url: 'https://example.com/cv',
      }),
    )
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(expectedByMemberSql, [member.id])
  })

  it('returns null when the member has no profile', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await expect(getProfileForMember(member.id)).resolves.toBeNull()
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(expectedByMemberSql, [member.id])
  })

  it('expands dictionaries into nested {id, name} objects and normalizes skills', async () => {
    vi.mocked(query).mockResolvedValueOnce([joinedRow])

    await expect(getProfileForMember(member.id)).resolves.toEqual({
      id: '5',
      member: '2',
      headline: 'Backend engineer',
      company: { id: '7', name: 'Acme' },
      role: { id: '1', name: 'Backend' },
      grade: { id: '2', name: 'Middle' },
      location: { id: '3', name: 'Москва' },
      work_format: { id: '4', name: 'Удалённо' },
      skills: [
        { id: '30', name: 'React' },
        { id: '31', name: 'Node.js' },
      ],
      experience_years: 4,
      cv_url: 'https://example.com/cv',
      profile_url: null,
      is_anonymous: false,
      search_status: 'hired',
    })
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(expectedByMemberSql, [member.id])
  })

  it('maps null dictionaries to null and empty skills to []', async () => {
    vi.mocked(query).mockResolvedValueOnce([
      {
        ...joinedRow,
        company_id: null,
        company_name: null,
        role_id: null,
        role_name: null,
        grade_id: null,
        grade_name: null,
        location_id: null,
        location_name: null,
        work_format_id: null,
        work_format_name: null,
        skills: null,
      },
    ])

    const profile = await getProfileForMember(member.id)
    expect(profile).toEqual(
      expect.objectContaining({
        company: null,
        role: null,
        grade: null,
        location: null,
        work_format: null,
        skills: [],
      }),
    )
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(expectedByMemberSql, [member.id])
  })
})

describe('upsertProfile', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(transaction).mockReset()
    hubState.anonymousProfiles = true
  })

  it('stores a valid https cv_url on the profile', async () => {
    vi.mocked(query).mockResolvedValueOnce([joinedRow])
    const txQueries = startTransaction([
      { ...joinedRow, cv_url: 'https://cdn.example.com/resume.pdf' },
    ])

    const result = await upsertProfile(member, {
      headline: 'Backend engineer',
      roleId: '1',
      cvUrl: 'https://cdn.example.com/resume.pdf',
    })

    expect(result).toEqual({
      id: '5',
      member: '2',
      headline: 'Backend engineer',
      company: { id: '7', name: 'Acme' },
      role: { id: '1', name: 'Backend' },
      grade: { id: '2', name: 'Middle' },
      location: { id: '3', name: 'Москва' },
      work_format: { id: '4', name: 'Удалённо' },
      skills: [
        { id: '30', name: 'React' },
        { id: '31', name: 'Node.js' },
      ],
      experience_years: 4,
      cv_url: 'https://cdn.example.com/resume.pdf',
      profile_url: null,
      is_anonymous: false,
      search_status: 'hired',
    })
    const updates = findQueries(txQueries, 'UPDATE tr_profiles')
    expect(updates).toHaveLength(1)
    expect(updates[0]?.text).toContain('cv_url')
    expect(updates[0]?.params).toEqual([
      '2',
      'Backend engineer',
      null,
      '1',
      null,
      null,
      null,
      null,
      'https://cdn.example.com/resume.pdf',
      null,
      false,
      'hired',
      '5',
    ])
    expect(findQueries(txQueries, 'DELETE FROM tr_profiles_tr_skills')).toHaveLength(0)
    expect(findQueries(txQueries, 'INSERT INTO tr_profiles_tr_skills')).toHaveLength(0)
    expect(query).toHaveBeenCalledTimes(1)
    expect(transaction).toHaveBeenCalledTimes(1)
  })

  it('rejects a cv_url that is not a valid URL', async () => {
    await expect(
      upsertProfile(member, {
        headline: 'Backend engineer',
        roleId: '1',
        cvUrl: 'not-a-url',
      }),
    ).rejects.toBeInstanceOf(PolicyViolationError)
    await expect(
      upsertProfile(member, {
        headline: 'Backend engineer',
        roleId: '1',
        cvUrl: 'not-a-url',
      }),
    ).rejects.toThrow('CV URL must be a valid URL')
    expect(transaction).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalled()
  })

  it.each(['nope', '', null])('rejects invalid searchStatus %j before writing', async (searchStatus) => {
    await expect(
      upsertProfile(member, {
        headline: 'Backend engineer',
        roleId: '1',
        searchStatus,
      }),
    ).rejects.toBeInstanceOf(PolicyViolationError)
    expect(transaction).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalled()
  })

  it('rejects skillIds="12" before touching skill links', async () => {
    await expect(
      upsertProfile(member, {
        headline: 'Backend engineer',
        roleId: '1',
        skillIds: '12' as unknown as string[],
      }),
    ).rejects.toThrow('skillIds must be an array of ids')
    expect(transaction).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalled()
  })

  it.each([[2147483648], ['2147483648']])(
    'rejects skillIds=[%j] before writing',
    async (skillId) => {
      await expect(
        upsertProfile(member, {
          headline: 'Backend engineer',
          roleId: '1',
          skillIds: [skillId] as unknown as string[],
        }),
      ).rejects.toThrow('skillIds must contain only integer ids')
      expect(transaction).not.toHaveBeenCalled()
      expect(query).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['companyId', { companyId: 'abc' }],
    ['roleId', { roleId: '01' }],
    ['gradeId', { gradeId: 1.5 }],
    ['locationId', { locationId: true }],
    ['workFormatId', { workFormatId: '' }],
  ] as const)('rejects invalid %s before writing', async (field, patch) => {
    await expect(
      upsertProfile(member, {
        headline: 'Backend engineer',
        roleId: '1',
        ...patch,
      } as Parameters<typeof upsertProfile>[1]),
    ).rejects.toThrow(`${field} must be an integer id or null`)
    expect(transaction).not.toHaveBeenCalled()
    expect(query).not.toHaveBeenCalled()
  })

  it.each(['true', 'false', 1, 0, null])(
    'rejects non-boolean isAnonymous %j before writing',
    async (isAnonymous) => {
      await expect(
        upsertProfile(member, {
          headline: 'Backend engineer',
          roleId: '1',
          isAnonymous: isAnonymous as unknown as boolean,
        }),
      ).rejects.toThrow('isAnonymous must be a boolean')
      expect(transaction).not.toHaveBeenCalled()
      expect(query).not.toHaveBeenCalled()
    },
  )

  it('accepts nullable dictionary ids and boolean isAnonymous', async () => {
    vi.mocked(query).mockResolvedValueOnce([])
    const txQueries = startTransaction(
      [
        {
          ...joinedRow,
          company_id: 7,
          is_anonymous: true,
        },
      ],
      12,
    )

    await upsertProfile(member, {
      headline: 'Backend engineer',
      companyId: '7',
      roleId: '1',
      gradeId: null,
      locationId: null,
      workFormatId: null,
      isAnonymous: true,
    })

    const inserts = findQueries(txQueries, 'INSERT INTO tr_profiles\n')
    expect(inserts).toHaveLength(1)
    expect(inserts[0]?.params?.[3]).toBe('7')
    expect(inserts[0]?.params?.[4]).toBe('1')
    expect(inserts[0]?.params?.[5]).toBeNull()
    expect(inserts[0]?.params?.[11]).toBe(true)
  })

  it('rejects anonymous profiles when the feature is disabled for the hub', async () => {
    hubState.anonymousProfiles = false

    await expect(
      upsertProfile(member, {
        headline: 'Backend engineer',
        roleId: '1',
        isAnonymous: true,
      }),
    ).rejects.toThrow('Anonymous profiles are disabled for this hub')
    expect(transaction).not.toHaveBeenCalled()
  })

  it('rewrites the skill junction inside the same transaction as the update', async () => {
    vi.mocked(query).mockResolvedValueOnce([joinedRow])
    const txQueries = startTransaction([joinedRow])

    const result = await upsertProfile(member, {
      headline: 'Backend engineer',
      roleId: '1',
      skillIds: ['30', '31'],
    })

    expect(result).toEqual({
      id: '5',
      member: '2',
      headline: 'Backend engineer',
      company: { id: '7', name: 'Acme' },
      role: { id: '1', name: 'Backend' },
      grade: { id: '2', name: 'Middle' },
      location: { id: '3', name: 'Москва' },
      work_format: { id: '4', name: 'Удалённо' },
      skills: [
        { id: '30', name: 'React' },
        { id: '31', name: 'Node.js' },
      ],
      experience_years: 4,
      cv_url: 'https://example.com/cv',
      profile_url: null,
      is_anonymous: false,
      search_status: 'hired',
    })

    expect(query).toHaveBeenCalledTimes(1)
    expect(transaction).toHaveBeenCalledTimes(1)

    const deletes = findQueries(txQueries, 'DELETE FROM tr_profiles_tr_skills')
    expect(deletes).toHaveLength(1)
    expect(deletes[0]?.params).toEqual(['5'])

    const inserts = findQueries(txQueries, 'INSERT INTO tr_profiles_tr_skills')
    expect(inserts).toHaveLength(2)
    expect(inserts.map((entry) => entry.params)).toEqual([['5', '30'], ['5', '31']])
  })

  it('skips junction statements when skillIds is empty', async () => {
    vi.mocked(query).mockResolvedValueOnce([joinedRow])
    const txQueries = startTransaction([joinedRow])

    const result = await upsertProfile(member, {
      headline: 'Backend engineer',
      roleId: '1',
      skillIds: [],
    })

    expect(result.skills).toEqual([
      { id: '30', name: 'React' },
      { id: '31', name: 'Node.js' },
    ])
    expect(findQueries(txQueries, 'DELETE FROM tr_profiles_tr_skills')).toHaveLength(0)
    expect(findQueries(txQueries, 'INSERT INTO tr_profiles_tr_skills')).toHaveLength(0)
  })

  it('creates a profile with a generated public_id and skills in one transaction', async () => {
    vi.mocked(query).mockResolvedValueOnce([])
    /** Row as stored from this input: only company/role/skills submitted,
     *  no cv/grade/location/work_format, junction rewritten to skill 30. */
    const createdRow = {
      id: 12,
      headline: 'Backend engineer',
      member: 2,
      experience_years: null,
      cv_url: null,
      profile_url: null,
      is_anonymous: false,
      search_status: 'hired',
      company_id: 7,
      company_name: 'Acme',
      role_id: 1,
      role_name: 'Backend',
      grade_id: null,
      grade_name: null,
      location_id: null,
      location_name: null,
      work_format_id: null,
      work_format_name: null,
      skills: [{ tr_skills_id: { id: 30, name: 'React' } }],
    }
    const txQueries = startTransaction([createdRow], 12)

    const result = await upsertProfile(member, {
      headline: 'Backend engineer',
      companyId: '7',
      roleId: '1',
      skillIds: ['30'],
    })

    expect(result).toEqual({
      id: '12',
      member: '2',
      headline: 'Backend engineer',
      company: { id: '7', name: 'Acme' },
      role: { id: '1', name: 'Backend' },
      grade: null,
      location: null,
      work_format: null,
      skills: [{ id: '30', name: 'React' }],
      experience_years: null,
      cv_url: null,
      profile_url: null,
      is_anonymous: false,
      search_status: 'hired',
    })
    expect(query).toHaveBeenCalledTimes(1)
    expect(transaction).toHaveBeenCalledTimes(1)

    const inserts = findQueries(txQueries, 'INSERT INTO tr_profiles\n')
    expect(inserts).toHaveLength(1)
    expect(inserts[0]?.text).toContain('public_id')
    expect(inserts[0]?.params?.[0]).toMatch(UUID_PATTERN)
    expect(inserts[0]?.params?.[1]).toBe('2')
    expect(inserts[0]?.params?.[2]).toBe('Backend engineer')

    const skillInserts = findQueries(txQueries, 'INSERT INTO tr_profiles_tr_skills')
    expect(skillInserts).toHaveLength(1)
    expect(skillInserts[0]?.params).toEqual(['12', '30'])

    const select = findQueries(txQueries, 'FROM tr_profiles p')
    expect(select).toHaveLength(1)
    expect(select[0]?.text).toBe(expectedByIdSql)
    expect(select[0]?.params).toEqual(['12'])
  })
})
