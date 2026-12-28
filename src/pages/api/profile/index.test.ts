import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { APIContext } from 'astro'

vi.mock('../../../lib/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/db')>()),
  query: vi.fn(),
  transaction: vi.fn(),
}))

import { query, transaction, type Transaction } from '../../../lib/db'
import { clearHubConfigCacheForTests } from '../../../lib/hubConfig'
import { resetRateLimitStoreForTests } from '../../../lib/rateLimit'
import { POST } from './index'

const authed = (url: string, init?: RequestInit): APIContext => {
  const request = new Request(url, init)
  return { request, url: new URL(request.url) } as unknown as APIContext
}

const joinedRow = {
  id: 5,
  headline: 'Backend engineer',
  member: 2,
  experience_years: null,
  cv_url: null,
  profile_url: null,
  is_anonymous: false,
  search_status: 'hired',
  company_id: null,
  company_name: null,
  role_id: 1,
  role_name: 'Backend',
  grade_id: null,
  grade_name: null,
  location_id: null,
  location_name: null,
  work_format_id: null,
  work_format_name: null,
  skills: null,
}

const postProfile = (body: Record<string, unknown>) =>
  POST(
    authed('http://localhost/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

const validBody = {
  headline: 'Backend engineer',
  roleId: '1',
}

const stubSuccessfulUpsert = (searchStatus = 'hired', existing = false) => {
  const writes: Array<{ text: string; params?: unknown[] }> = []
  vi.mocked(query).mockResolvedValueOnce(existing ? [joinedRow] : [])
  vi.mocked(transaction).mockImplementationOnce(async (work) =>
    work({
      query: async (text: string, params?: unknown[]) => {
        writes.push({ text, params })
        if (/^\s*select/i.test(text)) {
          return [{ ...joinedRow, search_status: searchStatus }]
        }
        return [{ id: joinedRow.id }]
      },
    } as unknown as Transaction),
  )
  return writes
}

const writtenSearchStatus = (writes: Array<{ text: string; params?: unknown[] }>) => {
  const insert = writes.find(
    (entry) => entry.text.includes('INSERT INTO tr_profiles') && !entry.text.includes('tr_skills'),
  )
  if (insert) {
    return insert.params?.[12]
  }
  const update = writes.find((entry) => entry.text.includes('UPDATE tr_profiles'))
  return update?.params?.[11]
}

describe('POST /api/profile', () => {
  beforeEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = 'token'
    process.env.TELEGRAM_CHAT_ID = '-1'
    process.env.TELEGRAM_WEBAPP_URL = 'https://example.com'
    clearHubConfigCacheForTests()
    vi.stubEnv('DEV_AUTH_USER', 'dev-local-agent')
    resetRateLimitStoreForTests()
    vi.mocked(query).mockReset()
    vi.mocked(transaction).mockReset()
  })

  it.each(['nope', '', null, 'ACTIVE', 1, true])(
    'returns 400 when searchStatus is %j and does not write',
    async (searchStatus) => {
      const response = await postProfile({ ...validBody, searchStatus })

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: 'searchStatus must be one of: active, passive, hired, hiring',
      })
      expect(query).not.toHaveBeenCalled()
      expect(transaction).not.toHaveBeenCalled()
    },
  )

  it.each(['active', 'passive', 'hired', 'hiring'] as const)(
    'accepts searchStatus %s',
    async (searchStatus) => {
      const writes = stubSuccessfulUpsert(searchStatus)

      const response = await postProfile({ ...validBody, searchStatus })

      expect(response.status).toBe(201)
      expect(await response.json()).toEqual({
        profile: expect.objectContaining({
          headline: 'Backend engineer',
          search_status: searchStatus,
        }),
      })
      expect(writtenSearchStatus(writes)).toBe(searchStatus)
    },
  )

  it.each(['active', 'passive', 'hired', 'hiring'] as const)(
    'updates a profile with searchStatus %s',
    async (searchStatus) => {
      const writes = stubSuccessfulUpsert(searchStatus, true)

      const response = await postProfile({ ...validBody, searchStatus })

      expect(response.status).toBe(201)
      expect(writtenSearchStatus(writes)).toBe(searchStatus)
    },
  )

  it('creates a profile when searchStatus is omitted', async () => {
    const writes = stubSuccessfulUpsert('hired')

    const response = await postProfile(validBody)

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({
      profile: expect.objectContaining({ search_status: 'hired' }),
    })
    expect(writtenSearchStatus(writes)).toBe('hired')
  })

  it('updates a profile to hired when searchStatus is omitted', async () => {
    const writes = stubSuccessfulUpsert('hired', true)

    const response = await postProfile(validBody)

    expect(response.status).toBe(201)
    expect(writtenSearchStatus(writes)).toBe('hired')
  })

  it('returns 400 when skillIds is "12" and does not touch skill links', async () => {
    const response = await postProfile({ ...validBody, skillIds: '12' })

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: 'skillIds must be an array of ids',
    })
    expect(query).not.toHaveBeenCalled()
    expect(transaction).not.toHaveBeenCalled()
  })

  it.each([[2147483648], ['2147483648']])(
    'returns 400 when skillIds is [%j] and does not write',
    async (skillId) => {
      const response = await postProfile({ ...validBody, skillIds: [skillId] })

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: 'skillIds must contain only integer ids',
      })
      expect(query).not.toHaveBeenCalled()
      expect(transaction).not.toHaveBeenCalled()
    },
  )

  it.each([
    [{ ...validBody, companyId: 'abc' }, 'companyId must be an integer id or null'],
    [{ ...validBody, roleId: '01' }, 'roleId must be an integer id or null'],
    [{ ...validBody, gradeId: 1.5 }, 'gradeId must be an integer id or null'],
    [{ ...validBody, locationId: true }, 'locationId must be an integer id or null'],
    [{ ...validBody, workFormatId: '' }, 'workFormatId must be an integer id or null'],
    [{ ...validBody, isAnonymous: 'true' }, 'isAnonymous must be a boolean'],
    [{ ...validBody, isAnonymous: 'false' }, 'isAnonymous must be a boolean'],
    [{ ...validBody, isAnonymous: 1 }, 'isAnonymous must be a boolean'],
  ] as const)('returns 400 for invalid dictionary or anonymity field %#', async (body, message) => {
    const response = await postProfile(body as Record<string, unknown>)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: message })
    expect(query).not.toHaveBeenCalled()
    expect(transaction).not.toHaveBeenCalled()
  })

  it.each([
    [{ roleId: '1' }, 'headline is required'],
    [{ headline: '   ', roleId: '1' }, 'headline is required'],
    [{ headline: 'x'.repeat(201), roleId: '1' }, 'Headline must be at most 200 characters'],
    [{ headline: 'Backend engineer' }, 'Profile requires headline and at least one of role, grade, or skills'],
    [{ ...validBody, cvUrl: 'not-a-url' }, 'CV URL must be a valid URL'],
    [{ ...validBody, cvUrl: 'http://example.com/cv' }, 'CV URL must use https'],
    [{ ...validBody, profileUrl: 'not-a-url' }, 'Profile URL must be a valid URL'],
    [{ ...validBody, experienceYears: -1 }, 'Experience years must be between 0 and 50'],
    [{ ...validBody, experienceYears: 51 }, 'Experience years must be between 0 and 50'],
    [{ ...validBody, experienceYears: 'five' }, 'Experience years must be between 0 and 50'],
    [
      { ...validBody, skillIds: Array.from({ length: 16 }, (_, i) => String(i + 1)) },
      'At most 15 skills allowed',
    ],
  ] as const)('returns 400 for invalid neighboring field %#', async (body, message) => {
    const response = await postProfile(body as Record<string, unknown>)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: message })
    expect(transaction).not.toHaveBeenCalled()
  })
})
