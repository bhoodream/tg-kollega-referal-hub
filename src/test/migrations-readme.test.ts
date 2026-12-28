// @vitest-environment node
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const migrationsDir = path.resolve(import.meta.dirname, '..', '..', 'migrations')
const readmePath = path.join(migrationsDir, 'README.md')

describe('migrations/README.md', () => {
  it('describes schema and constraints without linking to removed specs/', async () => {
    const readme = await readFile(readmePath, 'utf8')

    expect(readme).not.toContain('specs/001-referral-hub/release-blockers-clean-deploy-design.md')
    expect(readme).not.toContain('specs/001-referral-hub/directus-setup.md')
    expect(readme).not.toContain('specs/001-referral-hub/directus-constraints.md')
    expect(readme).not.toMatch(/\]\(\.\.\/specs\//)

    expect(readme).toContain('The tables below **are** the schema')
    expect(readme).toContain('npm run db:migrate')
    expect(readme).toMatch(/single-column primary key/)
    expect(readme).toMatch(/decision 9/)
    expect(readme).toMatch(/field list/)
    expect(readme).toMatch(/constraints/)
  })
})

describe('migrations/', () => {
  it('contains no specs/ source links in SQL files or README', async () => {
    const names = await readdir(migrationsDir)
    const hits: string[] = []

    for (const name of names) {
      const contents = await readFile(path.join(migrationsDir, name), 'utf8')
      if (contents.includes('specs/')) {
        hits.push(name)
      }
    }

    expect(hits).toEqual([])
  })

  it('contains no private ticket numbers in SQL comments', async () => {
    const names = (await readdir(migrationsDir)).filter((name) => name.endsWith('.sql'))
    const hits: string[] = []
    const privateTicket = /#\d+|!\d+|MR\s*!/i

    for (const name of names) {
      const contents = await readFile(path.join(migrationsDir, name), 'utf8')
      if (privateTicket.test(contents)) {
        hits.push(name)
      }
    }

    expect(hits).toEqual([])
  })
})
