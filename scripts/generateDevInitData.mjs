import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validate } from '@tma.js/init-data-node'
import { buildTelegramInitData, DEMO_TELEGRAM_USER } from '../src/lib/buildTelegramInitData.ts'
import { formatEnvValue } from '../src/lib/formatEnvValue.ts'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const envPath = resolve(rootDir, '.env')

const parseEnv = (content) => {
  const values = new Map()
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }
    const separator = trimmed.indexOf('=')
    if (separator === -1) {
      continue
    }
    const key = trimmed.slice(0, separator)
    let value = trimmed.slice(separator + 1)
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    values.set(key, value)
  }
  return values
}

const upsertEnvValue = (content, key, value) => {
  const line = `${key}=${formatEnvValue(value)}`
  const pattern = new RegExp(`^${key}=.*$`, 'm')
  if (pattern.test(content)) {
    return content.replace(pattern, line)
  }
  return `${content.trimEnd()}\n${line}\n`
}

const envContent = readFileSync(envPath, 'utf8')
const env = parseEnv(envContent)
const botToken = env.get('TELEGRAM_BOT_TOKEN')

if (!botToken) {
  console.error('TELEGRAM_BOT_TOKEN is missing in .env')
  process.exit(1)
}

const authDate = Math.floor(Date.now() / 1000)
const initData = await buildTelegramInitData({
  botToken,
  user: DEMO_TELEGRAM_USER,
  authDate,
})

try {
  validate(initData, botToken, { expiresIn: 86_400 })
} catch (error) {
  console.error('Generated initData failed validation:', error instanceof Error ? error.message : error)
  process.exit(1)
}

writeFileSync(envPath, upsertEnvValue(envContent, 'PUBLIC_DEV_TELEGRAM_INIT_DATA', initData))

console.log('Updated PUBLIC_DEV_TELEGRAM_INIT_DATA in .env')
console.log(
  `Demo user: ${DEMO_TELEGRAM_USER.first_name} ${DEMO_TELEGRAM_USER.last_name} (@${DEMO_TELEGRAM_USER.username}, id=${DEMO_TELEGRAM_USER.id})`,
)
console.log(`auth_date: ${authDate} (valid ~24h)`)
console.log('')
console.log(initData)
