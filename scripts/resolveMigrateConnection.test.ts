import pg from 'pg'
import { describe, expect, it } from 'vitest'
import {
  formatMigrateTarget,
  resolveMigrateConnection,
} from './resolveMigrateConnection.mjs'

const databaseUrl = 'postgres://hub:secret@localhost:5432/hub'
const specialPassword = 'a/b:c@d#e?f%'

describe('resolveMigrateConnection', () => {
  it('uses DATABASE_URL even when PG* variables are set', () => {
    const config = resolveMigrateConnection({
      DATABASE_URL: databaseUrl,
      PGHOST: 'postgres',
      PGUSER: 'other',
      PGPASSWORD: specialPassword,
      PGDATABASE: 'otherdb',
    })

    expect(config).toEqual({ connectionString: databaseUrl })
  })

  it('connects with PG* fields when DATABASE_URL is absent', () => {
    const config = resolveMigrateConnection({
      PGHOST: 'postgres',
      PGPORT: '5432',
      PGUSER: 'hub',
      PGPASSWORD: specialPassword,
      PGDATABASE: 'hub',
    })

    expect(config).toEqual({
      host: 'postgres',
      port: 5432,
      user: 'hub',
      password: specialPassword,
      database: 'hub',
    })
    expect(config).not.toHaveProperty('connectionString')
  })

  it('throws a clear error when neither DATABASE_URL nor PG* variables are set', () => {
    expect(() => resolveMigrateConnection({})).toThrow(
      /DATABASE_URL is not set/,
    )
    expect(() =>
      resolveMigrateConnection({
        PGHOST: 'postgres',
        PGUSER: 'hub',
        PGPASSWORD: specialPassword,
      }),
    ).toThrow(/PGDATABASE/)
  })

  it('throws when PGPASSWORD is an empty string', () => {
    expect(() =>
      resolveMigrateConnection({
        PGHOST: 'h',
        PGUSER: 'u',
        PGPASSWORD: '',
        PGDATABASE: 'd',
      }),
    ).toThrow(/DATABASE_URL is not set/)
  })

  it('throws a db-migrate error when PGPORT is not an integer', () => {
    expect(() =>
      resolveMigrateConnection({
        PGHOST: 'h',
        PGUSER: 'u',
        PGPASSWORD: 'p',
        PGDATABASE: 'd',
        PGPORT: 'abc',
      }),
    ).toThrow(/db-migrate: PGPORT must be an integer/)
  })
})

describe('formatMigrateTarget', () => {
  const socketPassword = 'socket-secret'
  const socketUrl = `postgres://user:${socketPassword}@/db?host=/sock&port=5432`

  it('formats a unix-socket URL without throwing or including the password', () => {
    const client = new pg.Client({ connectionString: socketUrl })

    expect(() => formatMigrateTarget(client)).not.toThrow()
    const target = formatMigrateTarget(client)
    expect(target).toBe('/sock:5432/db')
    expect(target).not.toContain(socketPassword)
  })

  it('formats a regular DATABASE_URL as host:port/database', () => {
    const client = new pg.Client({ connectionString: databaseUrl })

    expect(formatMigrateTarget(client)).toBe('localhost:5432/hub')
    expect(formatMigrateTarget(client)).not.toContain('secret')
  })

  it('formats the PG* path as host:port/database', () => {
    const config = resolveMigrateConnection({
      PGHOST: 'postgres',
      PGPORT: '5432',
      PGUSER: 'hub',
      PGPASSWORD: specialPassword,
      PGDATABASE: 'hub',
    })
    const client = new pg.Client(config)

    expect(formatMigrateTarget(client)).toBe('postgres:5432/hub')
    expect(formatMigrateTarget(client)).not.toContain(specialPassword)
  })
})
