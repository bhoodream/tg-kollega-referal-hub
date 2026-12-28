import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => ({
    telegram: {
      botToken: 'token',
      chatId: '-100',
      miniappUrl: 'https://t.me/bot/app',
    },
  })),
}))

vi.mock('./rateLimit', () => ({
  assertRateLimit: vi.fn(),
}))

vi.mock('./verifyChatMembership', () => ({
  verifyChatMembership: vi.fn(),
}))

vi.mock('./telegramBotApi', () => ({
  sendTelegramMessage: vi.fn(),
}))

vi.mock('./hubBotStats', () => ({
  buildHubBotStatsText: vi.fn(() => 'hub-stats'),
  buildMemberBotMyText: vi.fn(() => 'member-my'),
  buildMemberBotRefsText: vi.fn(() => 'member-refs'),
  loadHubBotStats: vi.fn(),
  loadMemberBotStats: vi.fn(),
}))

import { verifyChatMembership } from './verifyChatMembership'
import { sendTelegramMessage } from './telegramBotApi'
import { loadHubBotStats, loadMemberBotStats } from './hubBotStats'
import { handleBotCommand, handleTelegramBotUpdate } from './telegramBotUpdates'

describe('handleBotCommand', () => {
  beforeEach(() => {
    vi.mocked(verifyChatMembership).mockReset()
    vi.mocked(sendTelegramMessage).mockReset()
    vi.mocked(loadHubBotStats).mockReset()
    vi.mocked(loadMemberBotStats).mockReset()
  })

  it('allows /start without membership check', async () => {
    await handleBotCommand('start', { telegramUserId: 1, chatId: 1 })
    expect(verifyChatMembership).not.toHaveBeenCalled()
    expect(sendTelegramMessage).toHaveBeenCalled()
  })

  it('rejects non-members for /stats', async () => {
    vi.mocked(verifyChatMembership).mockRejectedValue(new Error('not member'))
    await handleBotCommand('stats', { telegramUserId: 1, chatId: 1 })
    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('только участникам'),
      }),
    )
    expect(loadHubBotStats).not.toHaveBeenCalled()
  })

  it('replies with hub stats for members', async () => {
    vi.mocked(verifyChatMembership).mockResolvedValue(undefined as never)
    vi.mocked(loadHubBotStats).mockResolvedValue({
      members: 3,
      publishedOpportunities: 1,
      openRequests: 2,
      activeProfiles: 1,
    })
    await handleBotCommand('stats', { telegramUserId: 1, chatId: 1 })
    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({ text: 'hub-stats' }),
    )
  })
})

describe('handleTelegramBotUpdate', () => {
  beforeEach(() => {
    vi.mocked(sendTelegramMessage).mockReset()
    vi.mocked(verifyChatMembership).mockReset()
  })

  it('ignores non-command updates', async () => {
    await handleTelegramBotUpdate({ update_id: 1 })
    expect(sendTelegramMessage).not.toHaveBeenCalled()
  })

  it('handles /help command update', async () => {
    await handleTelegramBotUpdate({
      update_id: 2,
      message: {
        message_id: 1,
        chat: { id: 99 },
        from: { id: 7 },
        text: '/help',
      },
    })
    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({ chatId: 99 }),
    )
  })
})
