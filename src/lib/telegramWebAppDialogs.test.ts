import { afterEach, describe, expect, it } from 'vitest'
import {
  callTelegramWebAppMethod,
  getTelegramWebApp,
  isTelegramWebAppVersionAtLeast,
  supportsTelegramWebAppBackButton,
  supportsTelegramWebAppDialogs,
  supportsTelegramWebAppHaptics,
  supportsTelegramWebAppThemeColors,
  supportsTelegramWebAppVerticalSwipes,
} from './telegramWebAppDialogs'

describe('telegramWebAppDialogs', () => {
  afterEach(() => {
    delete window.Telegram
  })

  it('detects dialog support via isVersionAtLeast', () => {
    window.Telegram = {
      WebApp: {
        version: '6.0',
        isVersionAtLeast: () => false,
      },
    } as typeof window.Telegram

    const webApp = getTelegramWebApp()
    expect(webApp).toBeDefined()
    expect(supportsTelegramWebAppDialogs(webApp!)).toBe(false)
  })

  it('detects dialog support via version string', () => {
    window.Telegram = {
      WebApp: {
        version: '6.2',
      },
    } as typeof window.Telegram

    expect(supportsTelegramWebAppDialogs(getTelegramWebApp()!)).toBe(true)
  })

  it('returns false when version is below 6.2', () => {
    window.Telegram = {
      WebApp: {
        version: '6.0',
      },
    } as typeof window.Telegram

    expect(supportsTelegramWebAppDialogs(getTelegramWebApp()!)).toBe(false)
  })

  it('callTelegramWebAppMethod catches runtime unsupported errors', () => {
    expect(
      callTelegramWebAppMethod(() => {
        throw new Error('Method showPopup is not supported in version 6.0')
      }),
    ).toBe(false)
  })

  it('detects theme color support from version 6.1', () => {
    window.Telegram = {
      WebApp: {
        version: '6.1',
        isVersionAtLeast: (version: string) => version === '6.1',
      },
    } as typeof window.Telegram

    expect(supportsTelegramWebAppThemeColors(getTelegramWebApp()!)).toBe(true)
  })

  it('skips theme colors on version 6.0', () => {
    window.Telegram = {
      WebApp: {
        version: '6.0',
        isVersionAtLeast: () => false,
      },
    } as typeof window.Telegram

    expect(supportsTelegramWebAppThemeColors(getTelegramWebApp()!)).toBe(false)
    expect(isTelegramWebAppVersionAtLeast(getTelegramWebApp()!, '6.1')).toBe(false)
    expect(supportsTelegramWebAppHaptics(getTelegramWebApp()!)).toBe(false)
    expect(supportsTelegramWebAppBackButton(getTelegramWebApp()!)).toBe(false)
    expect(supportsTelegramWebAppVerticalSwipes(getTelegramWebApp()!)).toBe(false)
  })

  it('detects back button support from version 6.1', () => {
    window.Telegram = {
      WebApp: {
        version: '6.1',
        isVersionAtLeast: (version: string) => version === '6.1',
      },
    } as typeof window.Telegram

    expect(supportsTelegramWebAppBackButton(getTelegramWebApp()!)).toBe(true)
  })

  it('detects vertical swipes support from version 7.7', () => {
    window.Telegram = {
      WebApp: {
        version: '7.7',
        isVersionAtLeast: (version: string) => version === '7.7',
      },
    } as typeof window.Telegram

    expect(supportsTelegramWebAppVerticalSwipes(getTelegramWebApp()!)).toBe(true)
  })
})
