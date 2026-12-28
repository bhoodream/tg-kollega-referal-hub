#!/usr/bin/env node
// Generates migrations/0009_seed_dictionaries.sql from the canonical seed JSON
// in src/lib/seeds/.
//
// The JSON files stay the single source of truth (they are what the owner edits),
// the SQL file is committed so a fresh database gets its reference data with the
// plain migration run - no Directus Content/Import step anymore.
//
// Usage:
//   node scripts/generate-dictionary-seed.mjs          # write the SQL file
//   node scripts/generate-dictionary-seed.mjs --check  # fail if the file is stale

import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const seedsDir = path.join(repoRoot, 'src', 'lib', 'seeds')
const target = path.join(repoRoot, 'migrations', '0009_seed_dictionaries.sql')

const TABLES = [
  { table: 'tr_grades', file: 'tr_grades.json' },
  { table: 'tr_roles', file: 'tr_roles.json' },
  { table: 'tr_locations', file: 'tr_locations.json' },
  { table: 'tr_work_formats', file: 'tr_work_formats.json' },
]

const sqlString = (value) => `'${String(value).replaceAll("'", "''")}'`

const readSeed = async (file) => {
  const raw = await readFile(path.join(seedsDir, file), 'utf8')
  const parsed = JSON.parse(raw)
  if (!Array.isArray(parsed)) {
    throw new Error(`${file}: expected a JSON array`)
  }
  return parsed
}

const buildStatement = (table, rows) => {
  const values = rows
    .map(
      (row, index) =>
        `  (${sqlString(row.name)}, ${sqlString(row.slug)}, ${sqlString(row.status ?? 'published')}, ${Number(row.sort ?? index + 1)})`,
    )
    .join(',\n')

  return [
    `insert into ${table} (name, slug, status, sort) values`,
    values,
    'on conflict (slug) do update set',
    '  name = excluded.name,',
    '  status = excluded.status,',
    '  sort = excluded.sort;',
  ].join('\n')
}

const blocks = [
  '-- 0009 · Reference dictionary seeds',
  '-- GENERATED FILE - do not edit by hand.',
  '-- Generator: scripts/generate-dictionary-seed.mjs (source: src/lib/seeds/*.json).',
  '--',
  '-- Idempotent: rows are matched by slug, so re-applying the migration refreshes',
  '-- name/status/sort instead of duplicating. tr_companies and tr_skills are',
  '-- deliberately absent - they accumulate from the app (CREATABLE_DICTIONARIES).',
  '',
]

for (const { table, file } of TABLES) {
  const rows = await readSeed(file)
  blocks.push(`-- ${table} (${rows.length} rows, from seeds/${file})`)
  blocks.push(buildStatement(table, rows))
  blocks.push('')
}

const generated = `${blocks.join('\n').trimEnd()}\n`

const isCheck = process.argv.includes('--check')
const current = await readFile(target, 'utf8').catch(() => null)

if (isCheck) {
  if (current === generated) {
    console.log('dictionary seed SQL is up to date')
    process.exit(0)
  }
  console.error('dictionary seed SQL is stale - run: npm run db:seed:generate')
  process.exit(1)
}

await writeFile(target, generated)
console.log(`wrote ${path.relative(repoRoot, target)} (${generated.length} bytes)`)
