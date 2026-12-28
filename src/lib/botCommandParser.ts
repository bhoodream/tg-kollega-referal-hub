export type BotCommandName = 'start' | 'help' | 'stats' | 'my' | 'refs'

export type ParsedBotCommand = {
  command: BotCommandName
  telegramUserId: number
  chatId: number
}

const COMMAND_RE = /^\/(start|help|stats|my|refs)(?:@[A-Za-z0-9_]+)?(?:\s|$)/i

export const parseBotCommandUpdate = (update: unknown): ParsedBotCommand | null => {
  if (!update || typeof update !== 'object') {
    return null
  }

  const message = (update as { message?: unknown }).message
  if (!message || typeof message !== 'object') {
    return null
  }

  const text = (message as { text?: unknown }).text
  if (typeof text !== 'string' || !text.trim()) {
    return null
  }

  const match = COMMAND_RE.exec(text.trim())
  if (!match) {
    return null
  }

  const from = (message as { from?: { id?: unknown } }).from
  const chat = (message as { chat?: { id?: unknown } }).chat
  const telegramUserId = typeof from?.id === 'number' ? from.id : Number(from?.id)
  const chatId = typeof chat?.id === 'number' ? chat.id : Number(chat?.id)

  if (!Number.isFinite(telegramUserId) || !Number.isFinite(chatId)) {
    return null
  }

  return {
    command: match[1].toLowerCase() as BotCommandName,
    telegramUserId,
    chatId,
  }
}

export const BOT_COMMAND_DEFINITIONS: Array<{ command: BotCommandName; description: string }> = [
  { command: 'start', description: 'Открыть хаб и краткая справка' },
  { command: 'help', description: 'Список команд' },
  { command: 'stats', description: 'Сводка хаба: вакансии и заявки' },
  { command: 'my', description: 'Мои заявки и возможности' },
  { command: 'refs', description: 'Входящие запросы на реф' },
]
