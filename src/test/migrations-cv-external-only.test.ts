// @vitest-environment node
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const migrationPath = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  'migrations',
  '0011_drop_cv_file_storage.sql',
)

describe('0011_drop_cv_file_storage', () => {
  it('drops CV file tables and the profile cv_file column', async () => {
    const sql = await readFile(migrationPath, 'utf8')

    expect(sql).toMatch(/drop column if exists cv_file/i)
    expect(sql).toMatch(/drop table if exists tr_cv_share_links/i)
    expect(sql).toMatch(/drop table if exists tr_cv_uploads/i)
    expect(sql).toMatch(/drop table if exists tr_files/i)
  })
})
