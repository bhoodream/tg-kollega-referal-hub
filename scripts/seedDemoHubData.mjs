import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeDbPool, resolveDbConnection } from '../src/lib/db.ts'
import { DEMO_HUB_MANIFEST } from '../src/lib/seeds/demo-hub-manifest.ts'
import { createDemoHubSeedClient, runDemoHubSeed } from '../src/lib/demoHubSeed.ts'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: resolve(rootDir, '.env') })

const reset = process.argv.includes('--reset-demo')

try {
  resolveDbConnection()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}

try {
  const client = createDemoHubSeedClient()

  console.log(reset ? 'Resetting and seeding demo hub data...' : 'Seeding demo hub data (with public_id backfill)...')

  const result = await runDemoHubSeed(client, DEMO_HUB_MANIFEST, {
    reset,
    log: (message) => console.log(`  ${message}`),
  })

  console.log('')
  console.log('Demo hub seed complete.')
  console.log(`  Members: ${result.memberIds.size}`)
  console.log(`  Profiles: ${result.profileIds.size}`)
  console.log(`  Opportunities: ${result.opportunityIds.size}`)
  console.log(`  Requests: ${result.requestIds.size}`)
  console.log('')
  console.log('Login as demo user telegram_id=900000001 to verify all scenarios.')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await closeDbPool()
}
