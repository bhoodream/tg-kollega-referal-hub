import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
}))

import { query } from './db'
import {
  ensureMemberBothRole,
  findMemberByTelegramId,
  upsertMemberByTelegramId,
} from './memberService'
import type { TrMember } from './types'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Row exactly as node-pg returns it: `id` int4 → number, `telegram_id` int8 → string. */
const memberRow = {
  id: 2,
  public_id: 'member-pub-2',
  telegram_id: '900000001',
  display_name: 'Демо Тестов',
  telegram_username: 'demo_tr',
  role: 'candidate' as const,
  is_active: true,
}

const normalizedMember: TrMember = {
  ...memberRow,
  id: '2',
  telegram_id: 900_000_001,
}

const uniqueViolation = { code: '23505' }

describe('findMemberByTelegramId', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('finds member by telegram_id in a single query', async () => {
    vi.mocked(query).mockResolvedValueOnce([memberRow])

    await expect(findMemberByTelegramId(900_000_001)).resolves.toEqual(normalizedMember)
    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      'SELECT * FROM tr_members WHERE telegram_id = $1 LIMIT 1',
      [900000001],
    )
  })

  it('returns null when not found', async () => {
    vi.mocked(query).mockResolvedValueOnce([])
    await expect(findMemberByTelegramId(900_000_001)).resolves.toBeNull()
  })

  it('accepts a string telegram id and binds the same numeric value', async () => {
    vi.mocked(query).mockResolvedValueOnce([memberRow])

    await expect(findMemberByTelegramId('900000001')).resolves.toEqual(normalizedMember)
    expect(query).toHaveBeenCalledWith(
      'SELECT * FROM tr_members WHERE telegram_id = $1 LIMIT 1',
      [900000001],
    )
  })
})

describe('upsertMemberByTelegramId', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('updates an existing member without touching photo_url', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ ...memberRow, display_name: 'Новое имя' }])

    const result = await upsertMemberByTelegramId({
      telegramId: 900_000_001,
      displayName: 'Новое имя',
      username: 'demo_tr',
    })

    expect(query).toHaveBeenCalledTimes(2)
    expect(query).toHaveBeenNthCalledWith(
      2,
      'UPDATE tr_members SET display_name = $1, telegram_username = $2, is_active = $3 WHERE id = $4 RETURNING *',
      ['Новое имя', 'demo_tr', true, '2'],
    )
    expect(result.display_name).toBe('Новое имя')
    expect(result.id).toBe('2')
  })

  it('syncs photo_url when it changes', async () => {
    const photoUrl = 'https://t.me/i/userpic/320/avatar.svg'
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ ...memberRow, photo_url: photoUrl }])

    await upsertMemberByTelegramId({
      telegramId: 900_000_001,
      displayName: 'Демо Тестов',
      username: 'demo_tr',
      photoUrl,
    })

    expect(query).toHaveBeenNthCalledWith(
      2,
      'UPDATE tr_members SET display_name = $1, telegram_username = $2, is_active = $3, photo_url = $4 WHERE id = $5 RETURNING *',
      ['Демо Тестов', 'demo_tr', true, photoUrl, '2'],
    )
  })

  it('skips photo_url update when unchanged', async () => {
    const photoUrl = 'https://t.me/i/userpic/320/avatar.svg'
    vi.mocked(query)
      .mockResolvedValueOnce([{ ...memberRow, photo_url: photoUrl }])
      .mockResolvedValueOnce([memberRow])

    await upsertMemberByTelegramId({
      telegramId: 900_000_001,
      displayName: 'Демо Тестов',
      username: 'demo_tr',
      photoUrl,
    })

    const [updateSql] = vi.mocked(query).mock.calls[1]
    expect(updateSql).toBe(
      'UPDATE tr_members SET display_name = $1, telegram_username = $2, is_active = $3 WHERE id = $4 RETURNING *',
    )
    expect(updateSql).not.toContain('photo_url')
  })

  it('creates a member with photo_url when none exists', async () => {
    const photoUrl = 'https://t.me/i/userpic/320/avatar.svg'
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ ...memberRow, photo_url: photoUrl }])

    await upsertMemberByTelegramId({
      telegramId: 900_000_001,
      displayName: 'Демо Тестов',
      username: 'demo_tr',
      photoUrl,
    })

    expect(query).toHaveBeenNthCalledWith(
      2,
      'INSERT INTO tr_members (telegram_id, display_name, telegram_username, is_active, photo_url, role, public_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [900000001, 'Демо Тестов', 'demo_tr', true, photoUrl, 'both', expect.stringMatching(UUID_PATTERN)],
    )
  })

  it('creates a member when none exists', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([memberRow])

    const result = await upsertMemberByTelegramId({
      telegramId: 900_000_001,
      displayName: 'Демо Тестов',
      username: 'demo_tr',
    })

    expect(query).toHaveBeenNthCalledWith(
      2,
      'INSERT INTO tr_members (telegram_id, display_name, telegram_username, is_active, photo_url, role, public_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [900000001, 'Демо Тестов', 'demo_tr', true, null, 'both', expect.stringMatching(UUID_PATTERN)],
    )
    expect(result).toEqual(normalizedMember)
  })

  it('updates after a unique violation race on create', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(uniqueViolation)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ ...memberRow, display_name: 'Новое имя' }])

    const result = await upsertMemberByTelegramId({
      telegramId: 900_000_001,
      displayName: 'Новое имя',
      username: 'demo_tr',
    })

    expect(query).toHaveBeenCalledTimes(4)
    expect(query).toHaveBeenNthCalledWith(
      4,
      'UPDATE tr_members SET display_name = $1, telegram_username = $2, is_active = $3 WHERE id = $4 RETURNING *',
      ['Новое имя', 'demo_tr', true, '2'],
    )
    expect(result).toEqual({ ...normalizedMember, display_name: 'Новое имя' })
  })

  it('rethrows the original error when the raced member is not found', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(uniqueViolation)
      .mockResolvedValueOnce([])

    await expect(
      upsertMemberByTelegramId({
        telegramId: 900_000_001,
        displayName: 'Новое имя',
        username: 'demo_tr',
      }),
    ).rejects.toBe(uniqueViolation)
    expect(query).toHaveBeenCalledTimes(3)
  })

  it('throws Not found when the raced member is deleted before the update', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(uniqueViolation)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([])

    await expect(
      upsertMemberByTelegramId({
        telegramId: 900_000_001,
        displayName: 'Новое имя',
        username: 'demo_tr',
      }),
    ).rejects.toThrow('Not found')
    expect(query).toHaveBeenCalledTimes(4)
  })
})

describe('ensureMemberBothRole', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
  })

  it('returns member unchanged when already both', async () => {
    const bothMember = { ...normalizedMember, role: 'both' as const }
    await expect(ensureMemberBothRole(bothMember)).resolves.toEqual(bothMember)
    expect(query).not.toHaveBeenCalled()
  })

  it('upgrades candidate role to both', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ ...memberRow, role: 'both' }])

    const result = await ensureMemberBothRole(normalizedMember)

    expect(query).toHaveBeenCalledWith(
      "UPDATE tr_members SET role = 'both' WHERE id = $1 RETURNING *",
      ['2'],
    )
    expect(result.role).toBe('both')
  })

  it('throws Not found when the member vanished before the update', async () => {
    vi.mocked(query).mockResolvedValueOnce([])
    await expect(ensureMemberBothRole(normalizedMember)).rejects.toThrow('Not found')
  })
})
