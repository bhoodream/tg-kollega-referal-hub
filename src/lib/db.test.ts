import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PoolConfig } from 'pg'

const pgMock = vi.hoisted(() => {
  type FakeQuery = ReturnType<typeof vi.fn>

  const state: { pools: InstanceType<typeof FakePool>[] } = { pools: [] }

  class FakePool {
    config: unknown
    query: FakeQuery
    connect: FakeQuery
    end: FakeQuery
    on: FakeQuery

    constructor(config: unknown) {
      this.config = config
      this.query = vi.fn()
      this.connect = vi.fn()
      this.end = vi.fn(async () => {})
      this.on = vi.fn()
      state.pools.push(this)
    }
  }

  return { state, FakePool }
})

vi.mock('pg', () => ({ Pool: pgMock.FakePool }))

import {
  closeDbPool,
  getDbPool,
  isForeignKeyViolation,
  isUniqueViolation,
  query,
  resolveDbConnection,
  transaction,
} from './db'

type ClientQuery = (
  text: string,
  params?: unknown[],
) => Promise<{ rows: Array<Record<string, unknown>> }>

const makeClient = () => ({
  query: vi.fn<ClientQuery>(async () => ({ rows: [], rowCount: 0 })),
  release: vi.fn(),
})

const lastPool = () => {
  const pool = pgMock.state.pools.at(-1)
  expect(pool, 'expected a Pool to have been created').toBeTruthy()
  return pool!
}

describe('resolveDbConnection', () => {
  it('uses connectionString when DATABASE_URL is set', () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    expect(resolveDbConnection()).toEqual({
      connectionString: 'postgres://user:pass@db.local:5433/trdb',
    })
  })

  it('prefers DATABASE_URL over PG* variables', () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    process.env.PGHOST = 'elsewhere.local'
    process.env.PGUSER = 'other'
    process.env.PGPASSWORD = 'other-pass'
    process.env.PGDATABASE = 'other-db'
    expect(resolveDbConnection()).toEqual({
      connectionString: 'postgres://user:pass@db.local:5433/trdb',
    })
  })

  it('resolves host/user/password/database from PG* variables', () => {
    process.env.PGHOST = 'pg.local'
    process.env.PGUSER = 'tr'
    process.env.PGPASSWORD = 'secret'
    process.env.PGDATABASE = 'trdb'
    expect(resolveDbConnection()).toEqual({
      host: 'pg.local',
      user: 'tr',
      password: 'secret',
      database: 'trdb',
    })
  })

  it('parses PGPORT into a numeric port', () => {
    process.env.PGHOST = 'pg.local'
    process.env.PGUSER = 'tr'
    process.env.PGPASSWORD = 'secret'
    process.env.PGDATABASE = 'trdb'
    process.env.PGPORT = '6543'
    expect(resolveDbConnection()).toEqual({
      host: 'pg.local',
      user: 'tr',
      password: 'secret',
      database: 'trdb',
      port: 6543,
    })
  })

  it('omits port when PGPORT is empty', () => {
    process.env.PGHOST = 'pg.local'
    process.env.PGUSER = 'tr'
    process.env.PGPASSWORD = 'secret'
    process.env.PGDATABASE = 'trdb'
    process.env.PGPORT = ''
    const config: PoolConfig = resolveDbConnection()
    expect(config).toEqual({
      host: 'pg.local',
      user: 'tr',
      password: 'secret',
      database: 'trdb',
    })
    expect('port' in config).toBe(false)
  })

  it('throws on non-integer PGPORT', () => {
    process.env.PGHOST = 'pg.local'
    process.env.PGUSER = 'tr'
    process.env.PGPASSWORD = 'secret'
    process.env.PGDATABASE = 'trdb'
    process.env.PGPORT = '65x3'
    expect(() => resolveDbConnection()).toThrowError(
      'db-migrate: PGPORT must be an integer, got "65x3"',
    )
  })

  it('throws when neither DATABASE_URL nor the PG* quartet is set', () => {
    expect(() => resolveDbConnection()).toThrowError(
      'DATABASE_URL is not set and PGHOST, PGUSER, PGPASSWORD, PGDATABASE are not all set',
    )
  })

  it('throws when only some PG* variables are set', () => {
    process.env.PGHOST = 'pg.local'
    process.env.PGUSER = 'tr'
    process.env.PGDATABASE = 'trdb'
    expect(() => resolveDbConnection()).toThrowError(
      'DATABASE_URL is not set and PGHOST, PGUSER, PGPASSWORD, PGDATABASE are not all set',
    )
  })
})

describe('getDbPool', () => {
  it('creates the pool lazily from the resolved connection', () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    const pool = getDbPool()
    expect(pgMock.state.pools).toHaveLength(1)
    expect(pool).toBe(lastPool())
    expect(lastPool().config).toEqual({
      connectionString: 'postgres://user:pass@db.local:5433/trdb',
    })
  })

  it('registers an error listener that logs only the code, never the error object', () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {})
    try {
      getDbPool()
      const pool = lastPool()
      expect(pool.on).toHaveBeenCalledTimes(1)
      expect(pool.on).toHaveBeenCalledWith('error', expect.any(Function))

      const failure = Object.assign(new Error('Connection terminated'), {
        code: 'ECONNRESET',
        client: {
          user: 'postgres',
          host: 'db.internal',
          database: 'hub',
          password: 's3cret',
        },
      })
      const handler = pool.on.mock.calls[0]?.[1] as (error: unknown) => void
      expect(() => handler(failure)).not.toThrow()
      expect(consoleError).toHaveBeenCalledTimes(1)

      const loggedArgs = consoleError.mock.calls[0] ?? []
      expect(loggedArgs).not.toContain(failure)
      const logged = loggedArgs.map((part) => String(part)).join(' ')
      expect(logged).toContain('ECONNRESET')
      for (const secret of ['postgres', 'db.internal', 'hub', 's3cret']) {
        expect(logged).not.toContain(secret)
      }
    } finally {
      consoleError.mockRestore()
    }
  })

  it('logs code "unknown" for pool errors without a code', () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {})
    try {
      getDbPool()
      const handler = lastPool().on.mock.calls[0]?.[1] as (
        error: unknown,
      ) => void
      handler(new Error('boom'))
      expect(consoleError).toHaveBeenCalledTimes(1)
      const logged = (consoleError.mock.calls[0] ?? [])
        .map((part) => String(part))
        .join(' ')
      expect(logged).toContain('unknown')
    } finally {
      consoleError.mockRestore()
    }
  })

  it('returns the same pool on repeated calls', () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    const first = getDbPool()
    const second = getDbPool()
    expect(second).toBe(first)
    expect(pgMock.state.pools).toHaveLength(1)
  })

  it('creates a fresh pool after closeDbPool', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    const first = getDbPool()
    await closeDbPool()
    const second = getDbPool()
    expect(second).not.toBe(first)
    expect(pgMock.state.pools).toHaveLength(2)
  })
})

describe('query', () => {
  it('delegates to pool.query and returns its rows', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    getDbPool()
    lastPool().query.mockResolvedValueOnce({ rows: [{ id: 7, name: 'op' }] })
    const rows = await query<{ id: number; name: string }>(
      'SELECT * FROM tr_opportunities WHERE id = $1',
      [7],
    )
    expect(rows).toEqual([{ id: 7, name: 'op' }])
    expect(lastPool().query).toHaveBeenCalledWith(
      'SELECT * FROM tr_opportunities WHERE id = $1',
      [7],
    )
  })

  it('runs without params', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    getDbPool()
    lastPool().query.mockResolvedValueOnce({ rows: [] })
    const rows = await query('SELECT 1')
    expect(rows).toEqual([])
    expect(lastPool().query).toHaveBeenCalledWith('SELECT 1', undefined)
  })
})

describe('transaction', () => {
  it('runs BEGIN, work and COMMIT on one client and returns the work result', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    getDbPool()
    const client = makeClient()
    client.query.mockImplementation(async (text: string) =>
      text === 'SELECT id FROM tr_members WHERE id = $1'
        ? { rows: [{ id: 3 }] }
        : { rows: [] },
    )
    lastPool().connect.mockResolvedValueOnce(client)

    const result = await transaction(async (tx) => {
      const rows = await tx.query<{ id: number }>(
        'SELECT id FROM tr_members WHERE id = $1',
        [3],
      )
      return rows[0]?.id ?? null
    })

    expect(result).toBe(3)
    expect(client.query.mock.calls.map(([text]) => text)).toEqual([
      'BEGIN',
      'SELECT id FROM tr_members WHERE id = $1',
      'COMMIT',
    ])
    expect(client.query).toHaveBeenCalledWith(
      'SELECT id FROM tr_members WHERE id = $1',
      [3],
    )
    expect(client.release).toHaveBeenCalledTimes(1)
  })

  it('rolls back and rethrows the original error when work throws', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    getDbPool()
    const client = makeClient()
    lastPool().connect.mockResolvedValueOnce(client)
    const failure = new Error('work failed')

    await expect(
      transaction(async () => {
        throw failure
      }),
    ).rejects.toBe(failure)

    expect(client.query.mock.calls.map(([text]) => text)).toEqual([
      'BEGIN',
      'ROLLBACK',
    ])
    expect(client.release).toHaveBeenCalledTimes(1)
    expect(client.release).toHaveBeenCalledWith()
  })

  it('rethrows the original error even when ROLLBACK itself fails', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    getDbPool()
    const client = makeClient()
    client.query.mockImplementation(async (text: string) => {
      if (text === 'ROLLBACK') {
        throw new Error('rollback failed')
      }
      return { rows: [] }
    })
    lastPool().connect.mockResolvedValueOnce(client)
    const failure = new Error('work failed')

    await expect(
      transaction(async () => {
        throw failure
      }),
    ).rejects.toBe(failure)

    expect(client.release).toHaveBeenCalledTimes(1)
    expect(client.release).toHaveBeenCalledWith(true)
  })
})

describe('isUniqueViolation', () => {
  it('detects pg code 23505', () => {
    expect(isUniqueViolation({ code: '23505' })).toBe(true)
  })

  it('rejects other codes and non-object errors', () => {
    expect(isUniqueViolation({ code: '23503' })).toBe(false)
    expect(isUniqueViolation(new Error('plain'))).toBe(false)
    expect(isUniqueViolation(null)).toBe(false)
    expect(isUniqueViolation(undefined)).toBe(false)
    expect(isUniqueViolation('23505')).toBe(false)
    expect(isUniqueViolation(42)).toBe(false)
  })
})

describe('isForeignKeyViolation', () => {
  it('detects pg code 23503', () => {
    expect(isForeignKeyViolation({ code: '23503' })).toBe(true)
  })

  it('rejects other codes and non-object errors', () => {
    expect(isForeignKeyViolation({ code: '23505' })).toBe(false)
    expect(isForeignKeyViolation(new Error('plain'))).toBe(false)
    expect(isForeignKeyViolation(null)).toBe(false)
    expect(isForeignKeyViolation(undefined)).toBe(false)
    expect(isForeignKeyViolation('23503')).toBe(false)
    expect(isForeignKeyViolation(42)).toBe(false)
  })
})

describe('closeDbPool', () => {
  it('ends the current pool', async () => {
    process.env.DATABASE_URL = 'postgres://user:pass@db.local:5433/trdb'
    const pool = getDbPool()
    await closeDbPool()
    expect(pool.end).toHaveBeenCalledTimes(1)
  })

  it('resolves without a pool ever being created', async () => {
    await expect(closeDbPool()).resolves.toBeUndefined()
    expect(pgMock.state.pools).toHaveLength(0)
  })
})

describe('module stays pg-agnostic of Directus env', () => {
  it('does not read DIRECTUS_* env', () => {
    process.env.DIRECTUS_URL = 'https://legacy-cms.example'
    process.env.DIRECTUS_TOKEN = 'token'
    expect(() => resolveDbConnection()).toThrowError(
      'DATABASE_URL is not set and PGHOST, PGUSER, PGPASSWORD, PGDATABASE are not all set',
    )
    expect(() => getDbPool()).toThrowError(
      'DATABASE_URL is not set and PGHOST, PGUSER, PGPASSWORD, PGDATABASE are not all set',
    )
  })
})

const envBackup = { ...process.env }

beforeEach(() => {
  process.env = { ...envBackup }
  delete process.env.DATABASE_URL
  delete process.env.PGHOST
  delete process.env.PGUSER
  delete process.env.PGPASSWORD
  delete process.env.PGDATABASE
  delete process.env.PGPORT
  delete process.env.DIRECTUS_URL
  delete process.env.DIRECTUS_TOKEN
  pgMock.state.pools.length = 0
})

afterEach(async () => {
  await closeDbPool()
})

afterAll(() => {
  process.env = envBackup
})
