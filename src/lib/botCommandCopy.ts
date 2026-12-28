import type { BotCommandName } from './botCommandParser'

export const buildBotStartText = (miniappUrl: string): string =>
  [
    'Коллега³ — реферальный хаб сообщества.',
    'Тёплые рекомендации в обход холодного ATS. Доступ только участникам чата.',
    '',
    miniappUrl ? `Открыть миниап: ${miniappUrl}` : 'Откройте миниап через Menu Button в чате.',
    'Команды: /help /stats /my /refs',
  ].join('\n')

export const buildBotHelpText = (
  commands: Array<{ command: BotCommandName; description: string }>,
): string =>
  ['Команды бота:', ...commands.map((item) => `/${item.command} — ${item.description}`)].join('\n')
