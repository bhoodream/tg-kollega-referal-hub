import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => ({
    telegram: { miniappUrl: 'https://t.me/bot/app' },
  })),
}))

vi.mock('./telegramBotApi', () => ({
  sendTelegramMessage: vi.fn(),
}))

import { sendTelegramMessage } from './telegramBotApi'
import {
  buildReferralCompletedNotifyText,
  buildReferralRequestNotifyText,
  buildReferralStatusNotifyText,
  notifyCandidateAboutReferralStatus,
  notifyReferralRequestCompleted,
  notifyReferrerAboutReferralRequest,
} from './referralRequestNotify'

describe('buildReferralRequestNotifyText', () => {
  it('includes candidate, opportunity and optional message', () => {
    const text = buildReferralRequestNotifyText({
      referrerTelegramId: 1,
      candidateDisplayName: 'Иван',
      opportunityTitle: 'Senior FE',
      requestMessage: 'Готов к системному дизайну',
    })
    expect(text).toContain('Иван')
    expect(text).toContain('Senior FE')
    expect(text).toContain('Готов к системному дизайну')
    expect(text).toContain('Хочу реф')
  })

  it('keeps the first-request heading when the request is not a repeat', () => {
    const text = buildReferralRequestNotifyText({
      referrerTelegramId: 1,
      candidateDisplayName: 'Иван',
      opportunityTitle: 'Senior FE',
    })
    expect(text).toContain('Новая заявка «Хочу реф»')
    expect(text).not.toContain('Повторная заявка')
  })

  it('uses the repeat heading when the pair already applied', () => {
    const text = buildReferralRequestNotifyText({
      referrerTelegramId: 1,
      candidateDisplayName: 'Иван',
      opportunityTitle: 'Senior FE',
      repeat: true,
    })
    expect(text).toContain('Повторная заявка «Хочу реф»')
    expect(text).not.toContain('Новая заявка')
  })
})

describe('notifyReferrerAboutReferralRequest', () => {
  beforeEach(() => {
    vi.mocked(sendTelegramMessage).mockReset()
  })

  it('sends DM to referrer', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)

    await notifyReferrerAboutReferralRequest({
      referrerTelegramId: 42,
      candidateDisplayName: 'Иван',
      opportunityTitle: 'Senior FE',
    })

    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        chatId: 42,
        parseMode: 'HTML',
        text: expect.stringContaining('Senior FE'),
      }),
    )
  })

  it('swallows telegram errors without throwing', async () => {
    vi.mocked(sendTelegramMessage).mockRejectedValue(new Error('telegram down'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(
      notifyReferrerAboutReferralRequest({
        referrerTelegramId: 42,
        candidateDisplayName: 'Иван',
        opportunityTitle: 'Senior FE',
      }),
    ).resolves.toBeUndefined()

    expect(errorSpy).toHaveBeenCalled()
    errorSpy.mockRestore()
  })
})

describe('buildReferralStatusNotifyText', () => {
  it('tells the candidate the referrer agreed', () => {
    const text = buildReferralStatusNotifyText({
      candidateTelegramId: 300,
      status: 'referred',
      opportunityTitle: 'Senior FE',
      referrerDisplayName: 'Иван',
    })
    expect(text).toContain('согласился')
    expect(text).toContain('Senior FE')
    expect(text).toContain('Иван')
  })

  it('tells the candidate the referrer declined and what to do next', () => {
    const text = buildReferralStatusNotifyText({
      candidateTelegramId: 300,
      status: 'rejected',
      opportunityTitle: 'Senior FE',
      miniappUrl: 'https://t.me/bot/app',
    })
    expect(text).toContain('отклонил')
    expect(text).toContain('другую возможность')
    expect(text).toContain('https://t.me/bot/app')
    expect(text).toContain('<a href="https://t.me/bot/app">Открыть</a>')
  })
})

describe('notifyCandidateAboutReferralStatus', () => {
  beforeEach(() => {
    vi.mocked(sendTelegramMessage).mockReset()
  })

  it('sends the status DM to the candidate id', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)
    await notifyCandidateAboutReferralStatus({
      candidateTelegramId: 300,
      status: 'referred',
      opportunityTitle: 'Senior FE',
    })
    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: 300,
      parseMode: 'HTML',
      text: expect.stringContaining('Senior FE'),
    })
  })

  it('does not throw when Telegram rejects the DM', async () => {
    vi.mocked(sendTelegramMessage).mockRejectedValue(new Error('chat not found'))
    await expect(
      notifyCandidateAboutReferralStatus({
        candidateTelegramId: 300,
        status: 'rejected',
        opportunityTitle: 'Senior FE',
      }),
    ).resolves.toBeUndefined()
  })
})

describe('buildReferralCompletedNotifyText', () => {
  it('asks for feedback and names the other side', () => {
    const text = buildReferralCompletedNotifyText({
      telegramId: 100,
      counterpartName: 'Кандидат',
      opportunityTitle: 'Senior FE',
      recipientRole: 'referrer',
    })
    expect(text).toContain('Заявка закрыта')
    expect(text).toContain('Кандидат')
    expect(text).toContain('отзыв')
  })

  it('asks the candidate to review the referrer', () => {
    const text = buildReferralCompletedNotifyText({
      telegramId: 300,
      counterpartName: 'Иван',
      opportunityTitle: 'Senior FE',
      recipientRole: 'candidate',
    })
    expect(text).toContain('Оставьте отзыв о реферере')
    expect(text).not.toContain('о реферале')
    expect(text).not.toContain('о кандидате')
  })

  it('asks the referrer to review the candidate', () => {
    const text = buildReferralCompletedNotifyText({
      telegramId: 100,
      counterpartName: 'Мария',
      opportunityTitle: 'Senior FE',
      recipientRole: 'referrer',
    })
    expect(text).toContain('Оставьте отзыв о кандидате')
    expect(text).not.toContain('о реферале')
    expect(text).not.toContain('о реферере')
  })
})

const REQUEST_ID = '22222222-2222-4222-8222-222222222222'
const OPPORTUNITY_ID = '11111111-1111-4111-8111-111111111111'
const MINIAPP_URL = 'https://t.me/bot/app'

describe('referral notify HTML links', () => {
  it('links a new request through startapp on the word Открыть', () => {
    const text = buildReferralRequestNotifyText({
      referrerTelegramId: 1,
      candidateDisplayName: 'Иван',
      opportunityTitle: 'Senior FE',
      miniappUrl: MINIAPP_URL,
      requestId: REQUEST_ID,
    })
    expect(text).toContain(
      `<a href="https://t.me/bot?startapp=req_${REQUEST_ID}">Открыть</a>`,
    )
    expect(text).not.toContain('Открыть: https://')
  })

  it('links a status DM to the request card when the id is a uuid', () => {
    const text = buildReferralStatusNotifyText({
      candidateTelegramId: 300,
      status: 'referred',
      opportunityTitle: 'Senior FE',
      miniappUrl: MINIAPP_URL,
      requestId: REQUEST_ID,
    })
    expect(text).toContain(
      `<a href="https://t.me/bot?startapp=req_${REQUEST_ID}">Открыть</a>`,
    )
  })

  it('links a completed DM to the request card when the id is a uuid', () => {
    const text = buildReferralCompletedNotifyText({
      telegramId: 100,
      counterpartName: 'Кандидат',
      opportunityTitle: 'Senior FE',
      recipientRole: 'referrer',
      miniappUrl: MINIAPP_URL,
      requestId: REQUEST_ID,
    })
    expect(text).toContain(
      `<a href="https://t.me/bot?startapp=req_${REQUEST_ID}">Открыть</a>`,
    )
  })

  it('links to the opportunity card when only the opportunity id is a uuid', () => {
    const text = buildReferralRequestNotifyText({
      referrerTelegramId: 1,
      candidateDisplayName: 'Иван',
      opportunityTitle: 'Senior FE',
      miniappUrl: MINIAPP_URL,
      opportunityId: OPPORTUNITY_ID,
    })
    expect(text).toContain(
      `<a href="https://t.me/bot?startapp=opp_${OPPORTUNITY_ID}">Открыть</a>`,
    )
  })

  it('falls back to the root miniappUrl when the id is missing or invalid', () => {
    const fallback = `<a href="${MINIAPP_URL}">Открыть</a>`

    expect(
      buildReferralRequestNotifyText({
        referrerTelegramId: 1,
        candidateDisplayName: 'Иван',
        opportunityTitle: 'Senior FE',
        miniappUrl: MINIAPP_URL,
      }),
    ).toContain(fallback)
    expect(
      buildReferralStatusNotifyText({
        candidateTelegramId: 300,
        status: 'rejected',
        opportunityTitle: 'Senior FE',
        miniappUrl: MINIAPP_URL,
        requestId: 'not-a-uuid',
      }),
    ).toContain(fallback)
    expect(
      buildReferralCompletedNotifyText({
        telegramId: 100,
        counterpartName: 'Кандидат',
        opportunityTitle: 'Senior FE',
        recipientRole: 'candidate',
        miniappUrl: MINIAPP_URL,
        requestId: 'req-pub-7',
      }),
    ).toContain(fallback)
  })

  it('escapes candidate, title and message so <>& do not break HTML', () => {
    const text = buildReferralRequestNotifyText({
      referrerTelegramId: 1,
      candidateDisplayName: 'A<B>&C',
      opportunityTitle: 'FE <script>',
      requestMessage: 'ping <>&',
      miniappUrl: MINIAPP_URL,
      requestId: REQUEST_ID,
    })
    expect(text).toContain('Кандидат: A&lt;B&gt;&amp;C')
    expect(text).toContain('Возможность: FE &lt;script&gt;')
    expect(text).toContain('Сообщение: ping &lt;&gt;&amp;')
    expect(text).not.toContain('A<B>&C')
    expect(text).toContain(
      `<a href="https://t.me/bot?startapp=req_${REQUEST_ID}">Открыть</a>`,
    )
  })

  it('escapes referrer and counterpart names in status and completed DMs', () => {
    const statusText = buildReferralStatusNotifyText({
      candidateTelegramId: 300,
      status: 'referred',
      opportunityTitle: 'Role <>&',
      referrerDisplayName: 'Ann <>&',
      miniappUrl: MINIAPP_URL,
    })
    expect(statusText).toContain('Возможность: Role &lt;&gt;&amp;')
    expect(statusText).toContain('Реферер: Ann &lt;&gt;&amp;')

    const completedText = buildReferralCompletedNotifyText({
      telegramId: 100,
      counterpartName: 'Bob <>&',
      opportunityTitle: 'Role <>&',
      recipientRole: 'referrer',
      miniappUrl: MINIAPP_URL,
    })
    expect(completedText).toContain('Возможность: Role &lt;&gt;&amp;')
    expect(completedText).toContain('Вторая сторона: Bob &lt;&gt;&amp;')
  })
})

describe('notifyReferralRequestCompleted', () => {
  beforeEach(() => {
    vi.mocked(sendTelegramMessage).mockReset()
  })

  it('sends HTML parse_mode with the completed DM', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)

    await notifyReferralRequestCompleted({
      telegramId: 100,
      counterpartName: 'Кандидат',
      opportunityTitle: 'Senior FE',
      recipientRole: 'referrer',
      requestId: REQUEST_ID,
    })

    expect(sendTelegramMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        chatId: 100,
        parseMode: 'HTML',
        text: expect.stringContaining(
          `<a href="https://t.me/bot?startapp=req_${REQUEST_ID}">Открыть</a>`,
        ),
      }),
    )
  })
})

