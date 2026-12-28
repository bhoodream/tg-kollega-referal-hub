import { describe, expect, it, vi } from 'vitest'
import { DEMO_HUB_MANIFEST, DEMO_USER_TELEGRAM_ID } from './seeds/demo-hub-manifest'
import type { DbRow } from './db'
import {
  createDemoHubSeedClient,
  ensureCompanies,
  indexByDemoKey,
  resolveDictionaryIdByName,
  resolveDictionaryIdBySlug,
  resolveMemberId,
  resolveOpportunityLookup,
  runDemoHubSeed,
  type DemoHubSeedClient,
} from './demoHubSeed'

vi.mock('./db', () => {
  const query = vi.fn(async () => [])
  const transaction = vi.fn(async <T>(work: (tx: unknown) => Promise<T>) => work({ query }))
  return { query, transaction, resolveDbConnection: vi.fn() }
})

describe('demoHubSeed resolvers', () => {
  const roles = [
    { id: 1, name: 'Frontend', slug: 'frontend' },
    { id: 19, name: 'System Analyst', slug: 'system-analyst' },
  ]
  const companies = [
    { id: 2, name: 'Альфа Банк' },
    { id: 4, name: 'Сбер' },
  ]

  it('resolves dictionary id by slug', () => {
    expect(resolveDictionaryIdBySlug(roles, 'frontend')).toBe(1)
    expect(resolveDictionaryIdBySlug(roles, 'missing')).toBeNull()
  })

  it('resolves dictionary id by name', () => {
    expect(resolveDictionaryIdByName(companies, 'Сбер')).toBe(4)
    expect(resolveDictionaryIdByName(companies, 'Unknown')).toBeNull()
  })

  it('indexes manifest entries by demoKey', () => {
    const indexed = indexByDemoKey(DEMO_HUB_MANIFEST.members)
    expect(indexed.get('demo-user')?.telegramId).toBe(900_000_001)
    expect(indexed.get('anna-referrer')?.role).toBe('referrer')
  })

  it('resolves member id from seeded map', () => {
    const members = new Map([
      ['demo-user', 2],
      ['anna-referrer', 5],
    ])
    expect(resolveMemberId(members, 'demo-user')).toBe(2)
    expect(() => resolveMemberId(members, 'missing')).toThrow('Unknown member demoKey')
  })

  it('builds opportunity lookup key from referrer and demoKey', () => {
    expect(resolveOpportunityLookup(2, 'anna-senior-frontend')).toBe('2:anna-senior-frontend')
  })
})

type Call = { text: string; params: unknown[] | undefined }

const PUBLIC_ID_TABLES = [
  'tr_members',
  'tr_profiles',
  'tr_opportunities',
  'tr_referral_requests',
  'tr_referral_feedback',
] as const

const updateTargetsRowId = (call: Call, rowId: number): boolean => {
  const sql = call.text.trimStart()
  if (!/^update/i.test(sql)) {
    return false
  }
  const table = /update\s+(\w+)/i.exec(sql)?.[1]
  if (!table || !PUBLIC_ID_TABLES.includes(table as (typeof PUBLIC_ID_TABLES)[number])) {
    return false
  }
  const whereClause = /\bwhere\b([\s\S]*)/i.exec(sql)?.[1] ?? ''
  const idParamIndexes = [...whereClause.matchAll(/\bid\s*=\s*\$(\d+)/gi)].map((match) =>
    Number(match[1]),
  )
  if (idParamIndexes.length > 0) {
    return idParamIndexes.some((index) => Number(call.params?.[index - 1]) === rowId)
  }
  return (call.params ?? []).some((param) => Number(param) === rowId)
}

/** Fake query/transaction client: dispatches SELECT rows per table,
 *  hands out synthetic ids on INSERT, records every statement. */
const makeSeedClient = (tables: Record<string, DbRow[]> = {}) => {
  const calls: Call[] = []
  let nextId = 100
  const run = async (text: string, params?: unknown[]): Promise<DbRow[]> => {
    calls.push({ text, params })
    if (/^select/i.test(text)) {
      const table = /from\s+(\w+)/i.exec(text)?.[1]
      return tables[table ?? ''] ?? []
    }
    if (/^insert/i.test(text) && /returning/i.test(text)) {
      return [{ id: nextId++ }]
    }
    if (/^update/i.test(text) && /set\s+public_id\s*=/i.test(text)) {
      const table = /update\s+(\w+)/i.exec(text)?.[1]
      const publicIdParam = /set\s+public_id\s*=\s*\$(\d+)/i.exec(text)?.[1]
      const idParam = /where\s+id\s*=\s*\$(\d+)/i.exec(text)?.[1]
      if (table && publicIdParam && idParam) {
        const row = (tables[table] ?? []).find(
          (item) => item.id === params?.[Number(idParam) - 1],
        )
        const requiresNull = /public_id\s+is\s+null/i.test(text)
        if (row && (!requiresNull || row.public_id == null)) {
          row.public_id = params?.[Number(publicIdParam) - 1] ?? null
          if (/returning/i.test(text)) {
            return [{ id: row.id }]
          }
        }
      }
    }
    return []
  }
  const query = vi.fn(run)
  const client = {
    query,
    transaction: async <T,>(work: (tx: { query: typeof query }) => Promise<T>) =>
      work({ query }),
  } as unknown as DemoHubSeedClient
  return { client, calls }
}

describe('updateTargetsRowId', () => {
  it('detects a leading-whitespace UPDATE of a foreign row id', () => {
    const call: Call = {
      text: '\n  UPDATE tr_members SET public_id = $1 WHERE id = $2',
      params: ['foreign-public-id', 1],
    }
    expect(updateTargetsRowId(call, 1)).toBe(true)
  })

  it('detects every id parameter in an OR WHERE, including a foreign id', () => {
    const call: Call = {
      text: 'UPDATE tr_members SET public_id = $1 WHERE id = $2 OR id = $3',
      params: ['demo-public-id', 7, 1],
    }
    expect(updateTargetsRowId(call, 1)).toBe(true)
    expect(updateTargetsRowId(call, 7)).toBe(true)
  })
})

describe('ensureCompanies', () => {
  it('creates missing companies via INSERT', async () => {
    const { client, calls } = makeSeedClient()
    const companyByName = new Map<string, number>([['Сбер', 4]])

    await ensureCompanies(client, ['Сбер', 'Альфа Банк'], companyByName)

    const inserts = calls.filter((call) => /insert into tr_companies/i.test(call.text))
    expect(inserts).toHaveLength(1)
    expect(inserts[0].params?.[0]).toBe('Альфа Банк')
    expect(companyByName.get('Альфа Банк')).toBe(100)
    expect(companyByName.get('Сбер')).toBe(4)
  })
})

describe('runDemoHubSeed', () => {
  it('seeds members, profiles and opportunities with public_id and junction rows', async () => {
    const { client, calls } = makeSeedClient()

    const result = await runDemoHubSeed(client, DEMO_HUB_MANIFEST)

    expect(result.memberIds.size).toBe(DEMO_HUB_MANIFEST.members.length)
    expect(result.profileIds.size).toBe(DEMO_HUB_MANIFEST.profiles.length)
    expect(result.opportunityIds.size).toBe(DEMO_HUB_MANIFEST.opportunities.length)
    expect(result.requestIds.size).toBe(DEMO_HUB_MANIFEST.requests.length)

    const memberInsert = calls.find((call) => /insert into tr_members/i.test(call.text))
    expect(memberInsert).toBeDefined()
    expect(String(memberInsert?.params?.[0])).toMatch(/^[0-9a-f-]{36}$/i)

    expect(
      calls.some((call) => /insert into tr_profiles_tr_skills/i.test(call.text)),
    ).toBe(true)
    expect(
      calls.some((call) => /insert into tr_opportunities_tr_skills/i.test(call.text)),
    ).toBe(true)

    const profileInsertIndex = calls.findIndex((call) =>
      /insert into tr_profiles/i.test(call.text),
    )
    const junctionIndex = calls.findIndex((call) =>
      /insert into tr_profiles_tr_skills/i.test(call.text),
    )
    expect(junctionIndex).toBeGreaterThan(profileInsertIndex)
  })

  it('reset branch deletes demo data before seeding', async () => {
    const staleTitle = DEMO_HUB_MANIFEST.opportunities.find(
      (item) => !item.matchExistingTitle,
    )!.title
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const { client, calls } = makeSeedClient({
      tr_referral_feedback: [{ id: 40, request: 30, author_side: 'referrer' }],
      tr_referral_requests: [{ id: 30, opportunity: 80, candidate: 7, status: 'new' }],
      tr_opportunities: [{ id: 80, title: staleTitle, referrer: 7 }],
      tr_members: [{ id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'candidate' }],
      tr_profiles: [{ id: 70, member: 7 }],
    })

    await runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })

    const deletes = calls.filter((call) => /^delete/i.test(call.text))
    const deletedTables = deletes.map((call) => /from\s+(\w+)/i.exec(call.text)?.[1])
    expect(deletedTables).toContain('tr_referral_feedback')
    expect(deletedTables).toContain('tr_referral_requests')
    expect(deletedTables).toContain('tr_opportunities')
    expect(deletedTables).toContain('tr_profiles')
    expect(deletedTables).toContain('tr_members')

    const firstDeleteIndex = calls.findIndex((call) => /^delete/i.test(call.text))
    const firstMemberInsertIndex = calls.findIndex((call) =>
      /insert into tr_members/i.test(call.text),
    )
    expect(firstDeleteIndex).toBeGreaterThanOrEqual(0)
    expect(firstDeleteIndex).toBeLessThan(firstMemberInsertIndex)
  })

  it('reset keeps foreign feedback from real users', async () => {
    const demoTitle = DEMO_HUB_MANIFEST.opportunities.find(
      (item) => !item.matchExistingTitle,
    )!.title
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const { client, calls } = makeSeedClient({
      tr_members: [
        { id: 1, telegram_id: '424242', display_name: 'Real User', role: 'both' },
        { id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'candidate' },
      ],
      tr_opportunities: [
        { id: 21, title: 'Real vacancy', referrer: 1 },
        { id: 80, title: demoTitle, referrer: 7 },
      ],
      tr_referral_requests: [
        { id: 31, opportunity: 21, candidate: 1, status: 'completed', completed_at: '2026-01-15T00:00:00.000Z' },
        { id: 30, opportunity: 80, candidate: 7, status: 'new' },
      ],
      tr_referral_feedback: [
        { id: 41, request: 31, author_side: 'candidate' },
        { id: 40, request: 30, author_side: 'referrer' },
      ],
      tr_profiles: [
        { id: 11, member: 1 },
        { id: 70, member: 7 },
      ],
    })

    await runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })

    const deletedFeedbackIds = calls
      .filter((call) => /delete from tr_referral_feedback/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deletedFeedbackIds).toContain(40)
    expect(deletedFeedbackIds).not.toContain(41)
  })

  it('reset does not delete a real vacancy whose title matches the manifest', async () => {
    const collidingTitle = DEMO_HUB_MANIFEST.opportunities.find(
      (item) => item.matchExistingTitle,
    )!.title
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const { client, calls } = makeSeedClient({
      tr_members: [
        { id: 1, telegram_id: '424242', display_name: 'Real Referrer', role: 'referrer' },
        { id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'referrer' },
      ],
      tr_opportunities: [
        { id: 21, title: collidingTitle, referrer: 1 },
        { id: 80, title: collidingTitle, referrer: 7 },
      ],
      tr_referral_requests: [
        { id: 31, opportunity: 21, candidate: 1, status: 'new' },
        { id: 30, opportunity: 80, candidate: 7, status: 'new' },
      ],
      tr_profiles: [
        { id: 11, member: 1 },
        { id: 70, member: 7 },
      ],
    })

    await runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })

    const deletedOpportunityIds = calls
      .filter((call) => /delete from tr_opportunities/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deletedOpportunityIds).toContain(80)
    expect(deletedOpportunityIds).not.toContain(21)

    const updatedForeignOpportunityIds = calls
      .filter((call) => /update tr_opportunities/i.test(call.text))
      .map((call) => call.params?.at(-1))
    expect(updatedForeignOpportunityIds).not.toContain(21)

    const deletedRequestIds = calls
      .filter((call) => /delete from tr_referral_requests/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deletedRequestIds).not.toContain(31)
  })

  it('reset aborts before delete when a request mixes demo and real participants', async () => {
    const demoTitle = DEMO_HUB_MANIFEST.opportunities.find(
      (item) => item.matchExistingTitle,
    )!.title
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const { client, calls } = makeSeedClient({
      tr_members: [
        { id: 1, telegram_id: '424242', display_name: 'Real Candidate', role: 'candidate' },
        { id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'referrer' },
      ],
      tr_opportunities: [{ id: 80, title: demoTitle, referrer: 7 }],
      tr_referral_requests: [{ id: 32, opportunity: 80, candidate: 1, status: 'new' }],
      tr_referral_feedback: [{ id: 42, request: 32, author_side: 'candidate' }],
      tr_profiles: [
        { id: 11, member: 1 },
        { id: 70, member: 7 },
      ],
    })

    await expect(runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })).rejects.toThrow(
      /request 32 mixes demo and non-demo participants/i,
    )

    const deletes = calls.filter((call) => /^delete/i.test(call.text))
    expect(deletes).toHaveLength(0)
    const deletedFeedbackIds = calls
      .filter((call) => /delete from tr_referral_feedback/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deletedFeedbackIds).not.toContain(42)
    const deletedRequestIds = calls
      .filter((call) => /delete from tr_referral_requests/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deletedRequestIds).not.toContain(32)
  })

  it('reset does not backfill public_id on foreign rows', async () => {
    const demoTitle = DEMO_HUB_MANIFEST.opportunities.find(
      (item) => !item.matchExistingTitle,
    )!.title
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const { client, calls } = makeSeedClient({
      tr_members: [
        {
          id: 1,
          telegram_id: '424242',
          display_name: 'Real User',
          role: 'both',
          public_id: null,
        },
        { id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'candidate' },
      ],
      tr_opportunities: [
        { id: 21, title: 'Real vacancy', referrer: 1, public_id: null },
        { id: 80, title: demoTitle, referrer: 7 },
      ],
      tr_referral_requests: [
        {
          id: 31,
          opportunity: 21,
          candidate: 1,
          status: 'completed',
          completed_at: '2026-01-15T00:00:00.000Z',
          public_id: null,
        },
        { id: 30, opportunity: 80, candidate: 7, status: 'new' },
      ],
      tr_referral_feedback: [
        { id: 41, request: 31, author_side: 'candidate', public_id: null },
        { id: 40, request: 30, author_side: 'referrer' },
      ],
      tr_profiles: [
        { id: 11, member: 1, public_id: null },
        { id: 70, member: 7 },
      ],
    })

    await runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })

    const foreignIds = [1, 11, 21, 31, 41]
    const foreignUpdates = calls.filter((call) =>
      foreignIds.some((rowId) => updateTargetsRowId(call, rowId)),
    )
    expect(foreignUpdates).toHaveLength(0)
  })

  it('reset backfills public_id on saved demo-user and profile without touching foreign rows', async () => {
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const tables = {
      tr_members: [
        {
          id: 1,
          telegram_id: '424242',
          display_name: 'Real User',
          role: 'both',
          public_id: null,
        },
        {
          id: 2,
          telegram_id: String(DEMO_USER_TELEGRAM_ID),
          display_name: 'Демо Тестов',
          role: 'both',
          public_id: null,
        },
        { id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'candidate' },
      ],
      tr_profiles: [
        { id: 11, member: 1, public_id: null },
        { id: 12, member: 2, public_id: null },
        { id: 70, member: 7 },
      ],
      tr_opportunities: [{ id: 21, title: 'Real vacancy', referrer: 1, public_id: null }],
      tr_referral_requests: [
        {
          id: 31,
          opportunity: 21,
          candidate: 1,
          status: 'completed',
          completed_at: '2026-01-15T00:00:00.000Z',
          public_id: null,
        },
      ],
      tr_referral_feedback: [{ id: 41, request: 31, author_side: 'candidate', public_id: null }],
    }
    const { client } = makeSeedClient(tables)

    await runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })

    expect(String(tables.tr_members.find((row) => row.id === 2)?.public_id)).toMatch(
      /^[0-9a-f-]{36}$/i,
    )
    expect(String(tables.tr_profiles.find((row) => row.id === 12)?.public_id)).toMatch(
      /^[0-9a-f-]{36}$/i,
    )
    expect(tables.tr_members.find((row) => row.id === 1)?.public_id).toBeNull()
    expect(tables.tr_profiles.find((row) => row.id === 11)?.public_id).toBeNull()
    expect(tables.tr_opportunities.find((row) => row.id === 21)?.public_id).toBeNull()
    expect(tables.tr_referral_requests.find((row) => row.id === 31)?.public_id).toBeNull()
    expect(tables.tr_referral_feedback.find((row) => row.id === 41)?.public_id).toBeNull()
  })

  it('reset reseed does not overwrite completed_at of completed requests outside the demo range', async () => {
    const collidingTitle = DEMO_HUB_MANIFEST.opportunities.find(
      (item) => !item.matchExistingTitle,
    )!.title
    const npcTelegramId = DEMO_HUB_MANIFEST.members.find(
      (member) => member.demoKey !== 'demo-user',
    )!.telegramId
    const preservedCompletedAt = '2026-01-15T12:34:56.000Z'
    const { client, calls } = makeSeedClient({
      tr_members: [
        { id: 1, telegram_id: '424242', display_name: 'Real Candidate', role: 'candidate' },
        { id: 2, telegram_id: '434343', display_name: 'Real Referrer', role: 'referrer' },
        { id: 7, telegram_id: String(npcTelegramId), display_name: 'NPC', role: 'referrer' },
      ],
      tr_opportunities: [
        { id: 21, title: collidingTitle, referrer: 2 },
        { id: 80, title: collidingTitle, referrer: 7 },
      ],
      tr_referral_requests: [
        {
          id: 31,
          opportunity: 21,
          candidate: 1,
          status: 'completed',
          completed_at: preservedCompletedAt,
          public_id: null,
        },
        { id: 30, opportunity: 80, candidate: 7, status: 'completed', completed_at: preservedCompletedAt },
      ],
      tr_profiles: [
        { id: 11, member: 1 },
        { id: 12, member: 2 },
        { id: 70, member: 7 },
      ],
    })

    await runDemoHubSeed(client, DEMO_HUB_MANIFEST, { reset: true })

    const deletedRequestIds = calls
      .filter((call) => /delete from tr_referral_requests/i.test(call.text))
      .map((call) => call.params?.[0])
    expect(deletedRequestIds).not.toContain(31)

    const realRequestUpdates = calls.filter(
      (call) =>
        /update tr_referral_requests/i.test(call.text) && call.params?.at(-1) === 31,
    )
    expect(realRequestUpdates).toHaveLength(0)
  })

  it('createDemoHubSeedClient builds the client from the db module', async () => {
    const db = await import('./db')
    const client = createDemoHubSeedClient()
    expect(client.query).toBe(db.query)
    expect(client.transaction).toBe(db.transaction)
    expect(vi.mocked(db.resolveDbConnection)).toHaveBeenCalled()
  })
})
