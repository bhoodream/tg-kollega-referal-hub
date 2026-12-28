import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeDbPool, query, resolveDbConnection } from '../src/lib/db.ts'
import { purgeDemoHubData } from '../src/lib/purgeDemoHubData.ts'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: resolve(rootDir, '.env') })

const execute = process.argv.includes('--execute')
const donationsOnly = process.argv.includes('--donations-only')
const dryRun = !execute

try {
  resolveDbConnection()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}

try {
  console.log(
    dryRun
      ? 'Dry-run purge of demo telegram_id range 900000001–900000099...'
      : 'EXECUTING purge of demo telegram_id range 900000001–900000099...',
  )

  const result = await purgeDemoHubData({ query }, { dryRun, donationsOnly })
  console.log(JSON.stringify(result, null, 2))
  if (dryRun) {
    console.log('Re-run with --execute to delete.')
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await closeDbPool()
}
