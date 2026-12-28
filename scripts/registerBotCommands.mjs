import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOT_COMMAND_DEFINITIONS } from '../src/lib/botCommandParser.ts'
import { setTelegramMyCommands } from '../src/lib/telegramBotApi.ts'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: resolve(rootDir, '.env') })

if (!process.env.TELEGRAM_BOT_TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN is required in .env')
  process.exit(1)
}

const ok = await setTelegramMyCommands(
  BOT_COMMAND_DEFINITIONS.map((item) => ({
    command: item.command,
    description: item.description,
  })),
)

console.log(ok ? 'Bot commands registered.' : 'Failed to register bot commands.')
process.exit(ok ? 0 : 1)
