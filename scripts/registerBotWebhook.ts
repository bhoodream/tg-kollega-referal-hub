import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSupportTelegramWebhookUrl } from '../src/lib/buildSupportTelegramWebhookUrl.ts'
import { getTelegramWebhookInfo, setTelegramWebhook } from '../src/lib/telegramBotApi.ts'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: resolve(rootDir, '.env') })

const requireEnv = (key: string): string => {
  const value = process.env[key]?.trim()
  if (!value) {
    console.error(`${key} is required in .env`)
    process.exit(1)
  }
  return value
}

requireEnv('TELEGRAM_BOT_TOKEN')
const webAppUrl = requireEnv('TELEGRAM_WEBAPP_URL')
const secretToken = requireEnv('TELEGRAM_WEBHOOK_SECRET')

if (secretToken.length < 1 || secretToken.length > 256) {
  console.error('TELEGRAM_WEBHOOK_SECRET must be 1–256 characters')
  process.exit(1)
}

if (!/^[A-Za-z0-9_-]+$/.test(secretToken)) {
  console.error('TELEGRAM_WEBHOOK_SECRET may only contain A-Z, a-z, 0-9, underscore and hyphen')
  process.exit(1)
}

const webhookUrl = buildSupportTelegramWebhookUrl(webAppUrl)
const dropPending = process.argv.includes('--drop-pending')

try {
  const ok = await setTelegramWebhook({
    url: webhookUrl,
    secretToken,
    dropPendingUpdates: dropPending,
  })
  if (!ok) {
    console.error('setWebhook returned false')
    process.exit(1)
  }

  const info = await getTelegramWebhookInfo()
  console.log('Webhook registered.')
  console.log(`url: ${info.url ?? '(empty)'}`)
  console.log(`pending_update_count: ${info.pending_update_count ?? 0}`)
  if (info.last_error_message) {
    console.log(`last_error_message: ${info.last_error_message}`)
  }
  console.log('secret_token is set (Telegram does not echo it back).')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
