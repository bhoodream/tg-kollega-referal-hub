import { describe, expect, it, vi } from 'vitest'
import type { DbRow } from './db'
import {
  isDemoTelegramId,
  purgeDemoHubData,
  type PurgeDemoHubClient,
  type PurgeDemoHubResult,
} from './purgeDemoHubData'

describe('isDemoTelegramId', () => {
  it('matches demo NPC range', () => {
    expect(isDemoTelegramId(900000001)).toBe(true)
    expect(isDemoTelegramId(900000099)).toBe(true)
    expect(isDemoTelegramId(42)).toBe(false)
  })
})

type Call = { text: string; params: unknown[] | undefined }

/** Fake query-client: dispatches rows per table, records every statement. */
const makeQueryClient = (tables: Record<string, DbRow[]> = {}) => {
  const calls: Call[] = []
  const query = vi.fn(async (text: string, params?: unknown[]): Promise<DbRow[]> => {
    calls.push({ text, params })
    if (/^select/i.test(text)) {
      const table = /from\s+(\w+)/i.exec(text)?.[1]
      return tables[table ?? ''] ?? []
    }
    return []
  })
  return { client: { query } as PurgeDemoHubClient, query, calls }
}

const emptyResult = (overrides: Partial<PurgeDemoHubResult> = {}): PurgeDemoHubResult => ({
  dryRun: false,
  donationsOnly: false,
  members: 0,
  profiles: 0,
  opportunities: 0,
  requests: 0,
  feedback: 0,
  donations: 0,
  ...overrides,
})

describe('purgeDemoHubData', () => {
  it('dry-run counts demo rows without deleting', async () => {
    const { client, calls } = makeQueryClient({
      tr_members: [
        { id: 1, telegram_id: '900000001' },
        { id: 2, telegram_id: '123' },
      ],
      tr_support_donations: [{ id: 10, member: 1 }],
      tr_opportunities: [{ id: 20, referrer: 1 }],
      tr_referral_requests: [{ id: 30, opportunity: 20, candidate: 2 }],
      tr_referral_feedback: [{ id: 40, request: 30 }],
      tr_profiles: [{ id: 50, member: 1 }],
    })

    const result = await purgeDemoHubData(client, { dryRun: true, donationsOnly: false })

    expect(result).toEqual(
      emptyResult({
        dryRun: true,
        members: 1,
        donations: 1,
        opportunities: 1,
        requests: 1,
        feedback: 1,
        profiles: 1,
      }),
    )
    expect(calls.some((call) => /^delete/i.test(call.text))).toBe(false)
  })

  it('execute deletes demo rows in FK-safe order', async () => {
    const { client, calls } = makeQueryClient({
      tr_members: [
        { id: 1, telegram_id: '900000001' },
        { id: 2, telegram_id: '123' },
      ],
      tr_support_donations: [
        { id: 10, member: 1 },
        { id: 11, member: 2 },
      ],
      tr_opportunities: [
        { id: 20, referrer: 1 },
        { id: 21, referrer: 2 },
      ],
      tr_referral_requests: [
        { id: 30, opportunity: 20, candidate: 1 },
        { id: 31, opportunity: 21, candidate: 2 },
      ],
      tr_referral_feedback: [
        { id: 40, request: 30 },
        { id: 41, request: 31 },
      ],
      tr_profiles: [
        { id: 50, member: 1 },
        { id: 51, member: 2 },
      ],
    })

    const result = await purgeDemoHubData(client, { dryRun: false, donationsOnly: false })

    expect(result).toEqual(
      emptyResult({
        members: 1,
        donations: 1,
        opportunities: 1,
        requests: 1,
        feedback: 1,
        profiles: 1,
      }),
    )

    const deleteOrder = calls
      .filter((call) => /^delete/i.test(call.text))
      .map((call) => /from\s+(\w+)/i.exec(call.text)?.[1])
    expect(deleteOrder).toEqual([
      'tr_referral_feedback',
      'tr_referral_requests',
      'tr_opportunities',
      'tr_support_donations',
      'tr_profiles',
      'tr_members',
    ])

    const deleteParams = calls
      .filter((call) => /^delete/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deleteParams).toEqual([[40], [30], [20], [10], [50], [1]])
  })

  it('donations-only deletes only demo donations', async () => {
    const { client, calls } = makeQueryClient({
      tr_members: [{ id: 1, telegram_id: '900000001' }],
      tr_support_donations: [
        { id: 10, member: 1 },
        { id: 11, member: 2 },
      ],
    })

    const result = await purgeDemoHubData(client, { dryRun: false, donationsOnly: true })

    expect(result).toEqual(emptyResult({ donationsOnly: true, members: 1, donations: 1 }))
    const deleteOrder = calls
      .filter((call) => /^delete/i.test(call.text))
      .map((call) => /from\s+(\w+)/i.exec(call.text)?.[1])
    expect(deleteOrder).toEqual(['tr_support_donations'])
    expect(calls.find((call) => /^delete/i.test(call.text))?.params?.[0]).toEqual([10])
  })

  it('defaults to dry-run when called without options', async () => {
    const { client, calls } = makeQueryClient({
      tr_members: [{ id: 1, telegram_id: '900000001' }],
      tr_support_donations: [{ id: 10, member: 1 }],
    })

    const result = await purgeDemoHubData(client)

    expect(result.dryRun).toBe(true)
    expect(result.donationsOnly).toBe(false)
    expect(result.members).toBe(1)
    expect(result.donations).toBe(1)
    expect(calls.some((call) => /^delete/i.test(call.text))).toBe(false)
  })

  it('executes deletes when dryRun is explicitly false', async () => {
    const { client, calls } = makeQueryClient({
      tr_members: [{ id: 1, telegram_id: '900000001' }],
    })

    const result = await purgeDemoHubData(client, { dryRun: false })

    expect(result.dryRun).toBe(false)
    expect(result.donationsOnly).toBe(false)
    const deleteOrder = calls
      .filter((call) => /^delete/i.test(call.text))
      .map((call) => /from\s+(\w+)/i.exec(call.text)?.[1])
    expect(deleteOrder).toEqual(['tr_members'])
    expect(calls.find((call) => /^delete/i.test(call.text))?.params?.[0]).toEqual([1])
  })
})
