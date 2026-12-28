// @vitest-environment node
// Issue #13/#22: after the full migration set a clean schema keeps
// tr_profiles.cv_url and has no CV file tables.
//
// Runs against TEST_DATABASE_URL the same way as
// migrations-junction-single-pk.integ.test.ts. Without that URL the suite
// is skipped.
import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import pg from 'pg'

const execFileAsync = promisify(execFile)
const databaseUrl = process.env.TEST_DATABASE_URL
const repoRoot = path.resolve(import.meta.dirname, '..', '..')

describe.skipIf(!databaseUrl)('migrations drop CV file storage tables', () => {
  let client: pg.Client

  beforeAll(async () => {
    client = new pg.Client({ connectionString: databaseUrl })
    await client.connect()
    await client.query('drop schema public cascade')
    await client.query('create schema public')
    await execFileAsync(process.execPath, [path.join(repoRoot, 'scripts', 'db-migrate.mjs')], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
    })
  })

  afterAll(async () => {
    await client?.end()
  })

  it('keeps cv_url and drops cv_file plus file tables', async () => {
    const tables = await client.query(
      `select table_name from information_schema.tables
        where table_schema = 'public'
          and table_name in ('tr_files', 'tr_cv_uploads', 'tr_cv_share_links')
        order by table_name`,
    )
    expect(tables.rows).toEqual([])

    const columns = await client.query(
      `select column_name from information_schema.columns
        where table_schema = 'public' and table_name = 'tr_profiles'
        order by column_name`,
    )
    const names = columns.rows.map((row: { column_name: string }) => row.column_name)
    expect(names).toContain('cv_url')
    expect(names).toContain('profile_url')
    expect(names).not.toContain('cv_file')
  })
})
