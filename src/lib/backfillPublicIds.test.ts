import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DbRow } from './db'
import { backfillPublicIds, PUBLIC_ID_BACKFILL_COLLECTIONS } from './backfillPublicIds'

describe('backfillPublicIds', () => {
  const query = vi.fn(async (_text: string, _params?: unknown[]): Promise<DbRow[]> => [])
  const client = { query } as unknown as Parameters<typeof backfillPublicIds>[0]

  beforeEach(() => {
    query.mockReset()
    query.mockImplementation(async () => [])
  })

  it('updates rows missing public_id', async () => {
    const select = vi.fn()
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      .mockResolvedValue([])
    query.mockImplementation(async (text: string, params?: unknown[]) => {
      return /^select/i.test(String(text)) ? select() : [{ id: params?.[1] }]
    })

    const updated = await backfillPublicIds(client)

    expect(updated).toBe(2)
    const updates = query.mock.calls.filter(([text]) => /^update/i.test(String(text)))
    expect(updates).toHaveLength(2)
    expect(String(updates[0][0])).toContain('AND public_id IS NULL')
    expect(String(updates[0][0])).toContain('RETURNING id')
    expect(updates[0][0]).toContain('tr_members')
    expect(String(updates[0][1]?.[0])).toMatch(/^[0-9a-f-]{36}$/i)
    expect(updates[0][1]?.[1]).toBe(1)
  })

  it('skips a row whose public_id was filled concurrently', async () => {
    const select = vi.fn()
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      .mockResolvedValue([])
    query.mockImplementation(async (text: string, params?: unknown[]) => {
      if (/^select/i.test(String(text))) {
        return select()
      }
      // row 2 got public_id between SELECT and UPDATE: UPDATE returns nothing
      return params?.[1] === 1 ? [{ id: 1 }] : []
    })
    const logs: string[] = []

    const updated = await backfillPublicIds(client, { log: (message) => logs.push(message) })

    expect(updated).toBe(1)
    const updates = query.mock.calls.filter(([text]) => /^update/i.test(String(text)))
    expect(updates).toHaveLength(2)
    expect(logs).toEqual(['Backfilled public_id for 1 rows in tr_members'])
  })

  it('returns zero when nothing to backfill', async () => {
    await expect(backfillPublicIds(client)).resolves.toBe(0)
    expect(query.mock.calls.some(([text]) => /^update/i.test(String(text)))).toBe(false)
    expect(query.mock.calls.filter(([text]) => /^select/i.test(String(text)))).toHaveLength(
      PUBLIC_ID_BACKFILL_COLLECTIONS.length,
    )
  })
})
