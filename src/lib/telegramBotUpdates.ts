import { getHubConfig } from './hubConfig'
import { assertRateLimit } from './rateLimit'
import { verifyChatMembership } from './verifyChatMembership'
import { sendTelegramMessage } from './telegramBotApi'
import {
  BOT_COMMAND_DEFINITIONS,
  parseBotCommandUpdate,
  type BotCommandName,
} from './botCommandParser'
import { buildBotHelpText, buildBotStartText } from './botCommandCopy'
import {
  buildHubBotStatsText,
  buildMemberBotMyText,
  buildMemberBotRefsText,
  loadHubBotStats,
  loadMemberBotStats,
} from './hubBotStats'

const reply = async (chatId: number, text: string): Promise<void> => {
  await sendTelegramMessage({ chatId, text })
}

const requireChatMember = async (telegramUserId: number): Promise<boolean> => {
  const hub = getHubConfig()
  try {
    await verifyChatMembership(hub.telegram.botToken, hub.telegram.chatId, telegramUserId)
    return true
  } catch {
    return false
  }
}

export const handleBotCommand = async (command: BotCommandName, input: {
  telegramUserId: number
  chatId: number
}): Promise<void> => {
  assertRateLimit(input.telegramUserId, 'read')

  if (command === 'start') {
    await reply(input.chatId, buildBotStartText(getHubConfig().telegram.miniappUrl))
    return
  }

  if (command === 'help') {
    await reply(input.chatId, buildBotHelpText(BOT_COMMAND_DEFINITIONS))
    return
  }

  const isMember = await requireChatMember(input.telegramUserId)
  if (!isMember) {
    await reply(
      input.chatId,
      'Команда доступна только участникам реферального чата. Вступите в чат и откройте миниап через Menu Button.',
    )
    return
  }

  if (command === 'stats') {
    const stats = await loadHubBotStats()
    await reply(input.chatId, buildHubBotStatsText(stats))
    return
  }

  const memberStats = await loadMemberBotStats(input.telegramUserId)
  if (!memberStats) {
    await reply(
      input.chatId,
      'Сначала откройте миниап один раз, чтобы создать профиль участника, затем повторите команду.',
    )
    return
  }

  if (command === 'refs') {
    await reply(
      input.chatId,
      buildMemberBotRefsText(memberStats, getHubConfig().telegram.miniappUrl),
    )
    return
  }

  await reply(input.chatId, buildMemberBotMyText(memberStats, getHubConfig().telegram.miniappUrl))
}

export const handleTelegramBotUpdate = async (update: unknown): Promise<void> => {
  const parsed = parseBotCommandUpdate(update)
  if (!parsed) {
    return
  }

  try {
    await handleBotCommand(parsed.command, {
      telegramUserId: parsed.telegramUserId,
      chatId: parsed.chatId,
    })
  } catch (error) {
    console.error('[telegram bot command]', error)
    try {
      await reply(parsed.chatId, 'Не удалось обработать команду. Попробуйте позже.')
    } catch {
      // ignore secondary failure
    }
  }
}
