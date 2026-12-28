import { describe, expect, it } from 'vitest'
import { parseBotCommandUpdate } from './botCommandParser'

describe('parseBotCommandUpdate', () => {
  it('parses slash commands with optional bot username', () => {
    expect(
      parseBotCommandUpdate({
        message: {
          text: '/stats@ColleagueBot',
          from: { id: 42 },
          chat: { id: 42 },
        },
      }),
    ).toEqual({ command: 'stats', telegramUserId: 42, chatId: 42 })
  })

  it('returns null for non-command messages', () => {
    expect(
      parseBotCommandUpdate({
        message: { text: 'hello', from: { id: 1 }, chat: { id: 1 } },
      }),
    ).toBeNull()
  })
})
