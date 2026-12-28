import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearHubConfigCacheForTests, getHubConfig } from './hubConfig'

vi.mock('./telegramBotApi', () => ({
  sendTelegramMessage: vi.fn(),
}))

import { sendTelegramMessage } from './telegramBotApi'
import {
  announceOpportunityPublished,
  announceReferralCompleted,
  buildOpportunityPublishedAnnounceText,
  buildReferralCompletedAnnounceText,
  resolveAnnounceDisplayName,
  resolveAnnounceTitle,
} from './communityAnnounce'

const envBackup = { ...process.env }

const setAnnouncementsFlag = (value: string | undefined): void => {
  if (value === undefined) {
    delete process.env.TR_FEATURE_ANNOUNCEMENTS
  } else {
    process.env.TR_FEATURE_ANNOUNCEMENTS = value
  }
  clearHubConfigCacheForTests()
}

beforeEach(() => {
  process.env = {
    ...envBackup,
    TELEGRAM_BOT_TOKEN: 'token',
    TELEGRAM_CHAT_ID: '-100500',
    TELEGRAM_WEBAPP_URL: 'https://example.com',
    TELEGRAM_MINIAPP_URL: 'https://t.me/bot/app',
  }
  setAnnouncementsFlag(undefined)
  vi.stubEnv('PROD', false)
})

afterEach(() => {
  process.env = envBackup
  clearHubConfigCacheForTests()
  vi.unstubAllEnvs()
  vi.mocked(sendTelegramMessage).mockReset()
  vi.restoreAllMocks()
})

describe('resolveAnnounceDisplayName', () => {
  const named = { memberId: 1, displayName: 'Иван' }

  it('falls back to «Участник» when displayName normalizes to nothing', () => {
    expect(resolveAnnounceDisplayName({ ...named, displayName: '\r\n', profile: null })).toBe(
      'Участник',
    )
    expect(resolveAnnounceDisplayName({ ...named, displayName: '', profile: null })).toBe(
      'Участник',
    )
    expect(resolveAnnounceDisplayName({ ...named, displayName: '   ', profile: null })).toBe(
      'Участник',
    )
  })

  it('falls back to «Участник» when memberId is missing', () => {
    expect(resolveAnnounceDisplayName({ memberId: null, displayName: 'Иван' })).toBe('Участник')
    expect(resolveAnnounceDisplayName({ displayName: 'Иван' })).toBe('Участник')
  })

  it('keeps the plain name when the profile was not found', () => {
    expect(resolveAnnounceDisplayName({ ...named, profile: null })).toBe('Иван')
  })

  it('keeps the plain name when the profile is not anonymous', () => {
    expect(resolveAnnounceDisplayName({ ...named, profile: { is_anonymous: false } })).toBe('Иван')
  })

  it('hides the name for an anonymous profile', () => {
    expect(resolveAnnounceDisplayName({ ...named, profile: { is_anonymous: true } })).toBe(
      'Участник (анонимно)',
    )
  })

  it('is fail-closed when is_anonymous is undefined or null', () => {
    expect(resolveAnnounceDisplayName({ ...named, profile: {} })).toBe('Участник (анонимно)')
    expect(resolveAnnounceDisplayName({ ...named, profile: { is_anonymous: undefined } })).toBe(
      'Участник (анонимно)',
    )
    expect(resolveAnnounceDisplayName({ ...named, profile: { is_anonymous: null } })).toBe(
      'Участник (анонимно)',
    )
  })

  it('keeps anonymity even when the member has no name', () => {
    expect(resolveAnnounceDisplayName({ memberId: 7, displayName: null, profile: {} })).toBe(
      'Участник (анонимно)',
    )
  })

  it('collapses line breaks and surrounding spaces into one space', () => {
    expect(resolveAnnounceDisplayName({ ...named, displayName: 'a\r\n\nb', profile: null })).toBe(
      'a b',
    )
  })
})

describe('resolveAnnounceTitle', () => {
  it('falls back to «Возможность» for empty titles', () => {
    expect(resolveAnnounceTitle('\r\n')).toBe('Возможность')
    expect(resolveAnnounceTitle('   ')).toBe('Возможность')
    expect(resolveAnnounceTitle('')).toBe('Возможность')
    expect(resolveAnnounceTitle(null)).toBe('Возможность')
    expect(resolveAnnounceTitle(undefined)).toBe('Возможность')
  })

  it('normalizes line breaks inside the title', () => {
    expect(resolveAnnounceTitle(' a\r\n\nb ')).toBe('a b')
  })
})

describe('buildOpportunityPublishedAnnounceText', () => {
  const referrer = { memberId: 1, displayName: 'Иван', profile: { is_anonymous: false } }

  it('builds the US-1 post with the link block', () => {
    expect(
      buildOpportunityPublishedAnnounceText({
        title: 'Senior FE',
        referrer,
        miniappUrl: 'https://t.me/bot/app',
      }),
    ).toBe(
      [
        'В хабе новая возможность',
        'Возможность: Senior FE',
        'Реферер: Иван',
        '',
        'Открыть: https://t.me/bot/app',
      ].join('\n'),
    )
  })

  it('omits the link block for an empty miniappUrl', () => {
    expect(
      buildOpportunityPublishedAnnounceText({ title: 'Senior FE', referrer, miniappUrl: '' }),
    ).toBe(['В хабе новая возможность', 'Возможность: Senior FE', 'Реферер: Иван'].join('\n'))
  })

  it('hides an anonymous referrer behind the anonymous label', () => {
    const text = buildOpportunityPublishedAnnounceText({
      title: 'Senior FE',
      referrer: { ...referrer, profile: { is_anonymous: true } },
      miniappUrl: '',
    })
    expect(text).toBe(
      [
        'В хабе новая возможность',
        'Возможность: Senior FE',
        'Реферер: Участник (анонимно)',
      ].join('\n'),
    )
  })

  it('links the opportunity card through startapp when the id is a uuid', () => {
    expect(
      buildOpportunityPublishedAnnounceText({
        title: 'Senior FE',
        referrer,
        miniappUrl: 'https://t.me/bot/app',
        opportunityId: '11111111-1111-4111-8111-111111111111',
      }),
    ).toBe(
      [
        'В хабе новая возможность',
        'Возможность: Senior FE',
        'Реферер: Иван',
        '',
        'Открыть: https://t.me/bot?startapp=opp_11111111-1111-4111-8111-111111111111',
      ].join('\n'),
    )
  })

  it('falls back to the root miniappUrl when the opportunity id is missing or invalid', () => {
    const root = [
      'В хабе новая возможность',
      'Возможность: Senior FE',
      'Реферер: Иван',
      '',
      'Открыть: https://t.me/bot/app',
    ].join('\n')

    expect(
      buildOpportunityPublishedAnnounceText({
        title: 'Senior FE',
        referrer,
        miniappUrl: 'https://t.me/bot/app',
      }),
    ).toBe(root)
    expect(
      buildOpportunityPublishedAnnounceText({
        title: 'Senior FE',
        referrer,
        miniappUrl: 'https://t.me/bot/app',
        opportunityId: 'not-a-uuid',
      }),
    ).toBe(root)
  })
})

describe('buildReferralCompletedAnnounceText', () => {
  const referrer = { memberId: 1, displayName: 'Иван', profile: { is_anonymous: false } }
  const candidate = { memberId: 2, displayName: 'Мария', profile: null }

  it('builds the US-2 post with the link block', () => {
    expect(
      buildReferralCompletedAnnounceText({
        title: 'Senior FE',
        referrer,
        candidate,
        miniappUrl: 'https://t.me/bot/app',
      }),
    ).toBe(
      [
        'Пара состоялась',
        'Возможность: Senior FE',
        'Реферер: Иван',
        'Кандидат: Мария',
        '',
        'Открыть: https://t.me/bot/app',
      ].join('\n'),
    )
  })

  it('omits the link block for a blank miniappUrl', () => {
    expect(
      buildReferralCompletedAnnounceText({
        title: 'Senior FE',
        referrer,
        candidate,
        miniappUrl: '   ',
      }),
    ).toBe(
      [
        'Пара состоялась',
        'Возможность: Senior FE',
        'Реферер: Иван',
        'Кандидат: Мария',
      ].join('\n'),
    )
  })

  it('links the completed request through startapp when the id is a uuid', () => {
    expect(
      buildReferralCompletedAnnounceText({
        title: 'Senior FE',
        referrer,
        candidate,
        miniappUrl: 'https://t.me/bot/app',
        requestId: '22222222-2222-4222-8222-222222222222',
      }),
    ).toBe(
      [
        'Пара состоялась',
        'Возможность: Senior FE',
        'Реферер: Иван',
        'Кандидат: Мария',
        '',
        'Открыть: https://t.me/bot?startapp=req_22222222-2222-4222-8222-222222222222',
      ].join('\n'),
    )
  })

  it('falls back to the root miniappUrl when the request id is missing or invalid', () => {
    const root = [
      'Пара состоялась',
      'Возможность: Senior FE',
      'Реферер: Иван',
      'Кандидат: Мария',
      '',
      'Открыть: https://t.me/bot/app',
    ].join('\n')

    expect(
      buildReferralCompletedAnnounceText({
        title: 'Senior FE',
        referrer,
        candidate,
        miniappUrl: 'https://t.me/bot/app',
      }),
    ).toBe(root)
    expect(
      buildReferralCompletedAnnounceText({
        title: 'Senior FE',
        referrer,
        candidate,
        miniappUrl: 'https://t.me/bot/app',
        requestId: 'foreign-payload',
      }),
    ).toBe(root)
  })
})

describe('announceOpportunityPublished', () => {
  const input = {
    title: 'Senior FE',
    referrer: { memberId: 1, displayName: 'Иван', profile: { is_anonymous: false } },
  }

  it('sends the post to the community chat', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)

    await announceOpportunityPublished(input)

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: getHubConfig().telegram.chatId,
      text: [
        'В хабе новая возможность',
        'Возможность: Senior FE',
        'Реферер: Иван',
        '',
        `Открыть: ${getHubConfig().telegram.miniappUrl}`,
      ].join('\n'),
    })
  })

  it('sends a startapp link when the opportunity id is a uuid', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)

    await announceOpportunityPublished({
      ...input,
      opportunityId: '11111111-1111-4111-8111-111111111111',
    })

    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: getHubConfig().telegram.chatId,
      text: [
        'В хабе новая возможность',
        'Возможность: Senior FE',
        'Реферер: Иван',
        '',
        'Открыть: https://t.me/bot?startapp=opp_11111111-1111-4111-8111-111111111111',
      ].join('\n'),
    })
  })

  it('does nothing when announcements are disabled', async () => {
    setAnnouncementsFlag('false')
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await announceOpportunityPublished(input)

    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('logs and swallows send failures', async () => {
    vi.mocked(sendTelegramMessage).mockRejectedValue(new Error('telegram down'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(announceOpportunityPublished(input)).resolves.toBeUndefined()

    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[hub-announce]'), expect.anything())
  })
})

describe('announceReferralCompleted', () => {
  const input = {
    title: 'Senior FE',
    referrer: { memberId: 1, displayName: 'Иван', profile: { is_anonymous: false } },
    candidate: { memberId: 2, displayName: 'Мария', profile: null },
  }

  it('sends the post to the community chat', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)

    await announceReferralCompleted(input)

    expect(sendTelegramMessage).toHaveBeenCalledTimes(1)
    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: getHubConfig().telegram.chatId,
      text: [
        'Пара состоялась',
        'Возможность: Senior FE',
        'Реферер: Иван',
        'Кандидат: Мария',
        '',
        `Открыть: ${getHubConfig().telegram.miniappUrl}`,
      ].join('\n'),
    })
  })

  it('sends a startapp link when the request id is a uuid', async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue(undefined)

    await announceReferralCompleted({
      ...input,
      requestId: '22222222-2222-4222-8222-222222222222',
    })

    expect(sendTelegramMessage).toHaveBeenCalledWith({
      chatId: getHubConfig().telegram.chatId,
      text: [
        'Пара состоялась',
        'Возможность: Senior FE',
        'Реферер: Иван',
        'Кандидат: Мария',
        '',
        'Открыть: https://t.me/bot?startapp=req_22222222-2222-4222-8222-222222222222',
      ].join('\n'),
    })
  })

  it('does nothing when announcements are disabled', async () => {
    setAnnouncementsFlag('0')
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await announceReferralCompleted(input)

    expect(sendTelegramMessage).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('logs and swallows send failures', async () => {
    vi.mocked(sendTelegramMessage).mockRejectedValue(new Error('telegram down'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(announceReferralCompleted(input)).resolves.toBeUndefined()

    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[hub-announce]'), expect.anything())
  })
})
