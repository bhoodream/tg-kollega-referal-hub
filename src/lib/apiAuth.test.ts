import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
}))

import { query } from './db'
import { ApiAuthError, handleApiError, updateRecord } from './apiAuth'
import { PolicyViolationError } from './hubPolicies'
import { RateLimitError } from './rateLimit'

/** Row exactly as node-pg returns it: `id` int4 → number, `telegram_id` int8 → string. */
const memberRow = {
  id: 2,
  public_id: 'member-pub-2',
  telegram_id: '900000001',
  display_name: 'Демо Тестов',
  role: 'candidate' as const,
  is_active: true,
}

describe('handleApiError', () => {
  let consoleError: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleError.mockRestore()
  })

  it('ApiAuthError → статус из ошибки', async () => {
    const response = handleApiError(new ApiAuthError('Missing Telegram initData', 401))
    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Missing Telegram initData' })
  })

  it('RateLimitError → 429 с Retry-After', async () => {
    const response = handleApiError(new RateLimitError(30))
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('30')
    await expect(response.json()).resolves.toEqual({ error: 'Too many requests' })
  })

  it('PolicyViolationError → statusCode', async () => {
    const response = handleApiError(new PolicyViolationError('Feedback already submitted', 409))
    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toEqual({ error: 'Feedback already submitted' })
  })

  it('Error с not found → 404', () => {
    expect(handleApiError(new Error('Member not found')).status).toBe(404)
  })

  it('Error Forbidden → 403', () => {
    expect(handleApiError(new Error('Forbidden')).status).toBe(403)
  })

  it.each(['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET'])(
    'код %s → 503 Database is unavailable',
    async (code) => {
      const response = handleApiError({ code, message: `connect ${code} 127.0.0.1:5432` })
      expect(response.status).toBe(503)
      await expect(response.json()).resolves.toEqual({ error: 'Database is unavailable' })
      expect(consoleError).toHaveBeenCalled()
    },
  )

  it('сообщение connect ECONNREFUSED без кода → 503', async () => {
    const response = handleApiError(new Error('connect ECONNREFUSED 127.0.0.1:5432'))
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({ error: 'Database is unavailable' })
  })

  it('сообщение connect ECONNREFUSED у объекта без Error и кода → 503', async () => {
    const response = handleApiError({ message: 'connect ECONNREFUSED 127.0.0.1:5432' })
    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toEqual({ error: 'Database is unavailable' })
  })

  it('ApiAuthError с сообщением connect ECONNREFUSED сохраняет исходный статус, не 503', async () => {
    const response = handleApiError(
      new ApiAuthError('connect ECONNREFUSED 127.0.0.1:5432', 401),
    )
    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({
      error: 'connect ECONNREFUSED 127.0.0.1:5432',
    })
  })

  it('прочая ошибка → 500 Internal server error', async () => {
    const response = handleApiError(new Error('boom'))
    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'Internal server error' })
  })
})

describe('updateRecord', () => {
  const queryMock = vi.mocked(query)

  beforeEach(() => {
    queryMock.mockReset()
  })

  it('обновляет tr_members и возвращает нормализованного мембера', async () => {
    queryMock.mockResolvedValue([{ ...memberRow, role: 'referrer' }])

    const member = await updateRecord('tr_members', '2', {
      role: 'referrer',
      role_changed_at: '2026-12-25T00:00:00.000Z',
    })

    expect(queryMock).toHaveBeenCalledTimes(1)
    expect(queryMock.mock.calls[0][0]).toBe(
      'UPDATE tr_members SET role = $1, role_changed_at = $2 WHERE id = $3 RETURNING *',
    )
    expect(queryMock.mock.calls[0][1]).toEqual([
      'referrer',
      '2026-12-25T00:00:00.000Z',
      '2',
    ])
    expect(member).toMatchObject({ id: '2', telegram_id: 900000001, role: 'referrer' })
  })

  it('пустой data возвращает текущего мембера без UPDATE', async () => {
    queryMock.mockResolvedValue([memberRow])

    const member = await updateRecord('tr_members', '2', {})

    expect(queryMock).toHaveBeenCalledTimes(1)
    expect(queryMock.mock.calls[0][0]).toBe('SELECT * FROM tr_members WHERE id = $1')
    expect(queryMock.mock.calls[0][1]).toEqual(['2'])
    expect(member.id).toBe('2')
    expect(member.telegram_id).toBe(900000001)
  })

  it('чужая коллекция → Not found', async () => {
    await expect(updateRecord('tr_profiles', '2', { role: 'referrer' })).rejects.toThrow(
      'Not found',
    )
    expect(queryMock).not.toHaveBeenCalled()
  })

  it('строка не найдена → Not found', async () => {
    queryMock.mockResolvedValue([])
    await expect(updateRecord('tr_members', '999', { role: 'referrer' })).rejects.toThrow(
      'Not found',
    )
  })
})
