import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: resolve(rootDir, '.env'), quiet: true })

const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is required in .env')
  process.exit(1)
}

const apiBase = (process.env.TELEGRAM_API_BASE_URL?.trim() || 'https://api.telegram.org').replace(
  /\/$/,
  '',
)

const redact = (value) => String(value).split(token).join('[redacted]')

const chatFromUpdate = (update) =>
  update.message?.chat ??
  update.edited_message?.chat ??
  update.channel_post?.chat ??
  update.edited_channel_post?.chat ??
  update.my_chat_member?.chat ??
  update.chat_member?.chat ??
  update.chat_join_request?.chat ??
  update.callback_query?.message?.chat ??
  null

try {
  const response = await fetch(`${apiBase}/bot${token}/getUpdates`)
  const payload = await response.json()
  if (!response.ok || !payload.ok) {
    console.error(redact(payload.description ?? 'Telegram getUpdates failed'))
    process.exit(1)
  }

  const chatIds = new Set()
  for (const update of payload.result ?? []) {
    const chatId = chatFromUpdate(update)?.id
    if (chatId !== undefined && chatId !== null) {
      chatIds.add(String(chatId))
    }
  }

  if (chatIds.size === 0) {
    console.error('No chat_id found in getUpdates')
    process.exit(1)
  }

  for (const chatId of chatIds) {
    console.log(chatId)
  }
} catch (error) {
  console.error(redact(error instanceof Error ? error.message : error))
  process.exit(1)
}
