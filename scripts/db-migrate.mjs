#!/usr/bin/env node
// Migration runner: applies migrations/*.sql in lexicographic order.
//
//   DATABASE_URL=postgres://user:pass@host:5432/db npm run db:migrate
//   DATABASE_URL=... npm run db:migrate -- --dry-run   # list what would run
//
// DATABASE_URL is used when it is set. Without it, the runner connects with
// PGHOST, PGUSER, PGPASSWORD, and PGDATABASE (PGPORT defaults to 5432).
//
// Every migration runs inside a transaction and is recorded in schema_migrations
// with a sha256 checksum, so a half-applied file can never be left behind and a
// fresh machine only needs this one command to get the full tr_* schema plus the
// reference dictionary seeds.

import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import pg from 'pg'
import {
  formatMigrateTarget,
  resolveMigrateConnection,
} from './resolveMigrateConnection.mjs'

const migrationsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'migrations',
)

let clientConfig
try {
  clientConfig = resolveMigrateConnection(process.env)
} catch (error) {
  const message = error.message.startsWith('db-migrate:')
    ? error.message
    : `db-migrate: ${error.message}`
  console.error(message)
  process.exit(2)
}

const dryRun = process.argv.includes('--dry-run')

const files = (await readdir(migrationsDir))
  .filter((name) => name.endsWith('.sql'))
  .sort()

if (files.length === 0) {
  console.error(`db-migrate: no *.sql files in ${migrationsDir}`)
  process.exit(2)
}

const client = new pg.Client(clientConfig)
await client.connect()

const target = formatMigrateTarget(client)
console.log(
  `db-migrate: target ${target}${dryRun ? ' (dry run)' : ''}`,
)
console.log(`db-migrate: ${files.length} migration files`)

await client.query(`
  create table if not exists schema_migrations (
    version     text primary key,
    checksum    text not null,
    applied_at  timestamptz not null default now()
  )
`)

let applied = 0
let skipped = 0

for (const file of files) {
  const sqlText = await readFile(path.join(migrationsDir, file), 'utf8')
  const checksum = createHash('sha256').update(sqlText).digest('hex')
  const existing = await client.query(
    'select checksum from schema_migrations where version = $1',
    [file],
  )

  if (existing.rows[0]) {
    if (existing.rows[0].checksum !== checksum) {
      console.warn(`skip    ${file}  WARNING: file changed after it was applied`)
    } else {
      console.log(`skip    ${file}  (already applied)`)
    }
    skipped += 1
    continue
  }

  if (dryRun) {
    console.log(`pending ${file}`)
    applied += 1
    continue
  }

  const startedAt = Date.now()
  await client.query('begin')
  try {
    await client.query(sqlText)
    await client.query(
      'insert into schema_migrations (version, checksum) values ($1, $2)',
      [file, checksum],
    )
    await client.query('commit')
    console.log(`apply   ${file}  (${Date.now() - startedAt} ms)`)
    applied += 1
  } catch (error) {
    await client.query('rollback')
    console.error(`FAILED  ${file}`)
    console.error(`        ${error.message}`)
    await client.end()
    process.exit(1)
  }
}

if (!dryRun) {
  // Proof the reference seeds landed: the point of 0009 is that a clean database
  // already has its dictionaries.
  const { rows } = await client.query(`
    select 'tr_grades' as table_name, count(*)::int as rows from tr_grades
    union all select 'tr_roles', count(*)::int from tr_roles
    union all select 'tr_locations', count(*)::int from tr_locations
    union all select 'tr_work_formats', count(*)::int from tr_work_formats
    union all select 'tr_companies', count(*)::int from tr_companies
    union all select 'tr_skills', count(*)::int from tr_skills
    order by 1
  `)
  console.log('db-migrate: dictionary row counts')
  for (const row of rows) {
    console.log(`  ${row.table_name.padEnd(16)} ${row.rows}`)
  }
}

await client.end()
console.log(
  `db-migrate: done - ${applied} applied, ${skipped} skipped${dryRun ? ' (dry run)' : ''}`,
)
