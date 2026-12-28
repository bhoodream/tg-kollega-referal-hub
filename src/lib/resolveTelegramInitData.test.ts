import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const retrieveRawInitDataMock = vi.fn<() => string | undefined>()

vi.mock('@telegram-apps/sdk', () => ({
  retrieveRawInitData: () => retrieveRawInitDataMock(),
}))

import {
  TELEGRAM_INIT_DATA_STORAGE_KEY,
  resolveTelegramInitData,
} from './resolveTelegramInitData'

const SAMPLE_INIT_DATA =
  'user=%7B%22id%22%3A1%7D&auth_date=123&hash=abc'

describe('resolveTelegramInitData', () => {
  beforeEach(() => {
    retrieveRawInitDataMock.mockReset()
    sessionStorage.clear()
    delete (window as Window & { Telegram?: unknown }).Telegram
  })

  afterEach(() => {
    sessionStorage.clear()
    delete (window as Window & { Telegram?: unknown }).Telegram
  })

  it('returns initData from retrieveRawInitData', () => {
    retrieveRawInitDataMock.mockReturnValue(SAMPLE_INIT_DATA)

    expect(resolveTelegramInitData()).toBe(SAMPLE_INIT_DATA)
    expect(sessionStorage.getItem(TELEGRAM_INIT_DATA_STORAGE_KEY)).toBe(SAMPLE_INIT_DATA)
  })

  it('falls back to window.Telegram.WebApp.initData', () => {
    retrieveRawInitDataMock.mockImplementation(() => {
      throw new Error('not in TMA')
    })
    window.Telegram = {
      WebApp: {
        initData: SAMPLE_INIT_DATA,
      },
    }

    expect(resolveTelegramInitData()).toBe(SAMPLE_INIT_DATA)
  })

  it('falls back to sessionStorage cache when live sources are empty', () => {
    retrieveRawInitDataMock.mockReturnValue(undefined)
    sessionStorage.setItem(TELEGRAM_INIT_DATA_STORAGE_KEY, SAMPLE_INIT_DATA)

    expect(resolveTelegramInitData()).toBe(SAMPLE_INIT_DATA)
  })

  it('prefers WebApp.initData over retrieveRawInitData', () => {
    const sdkInitData = 'user=%7B%22id%22%3A2%7D&auth_date=456&hash=def'
    retrieveRawInitDataMock.mockReturnValue(sdkInitData)
    window.Telegram = {
      WebApp: {
        initData: SAMPLE_INIT_DATA,
      },
    }

    expect(resolveTelegramInitData()).toBe(SAMPLE_INIT_DATA)
  })

  it('returns empty string when no source is available', () => {
    retrieveRawInitDataMock.mockReturnValue(undefined)

    expect(resolveTelegramInitData()).toBe('')
  })
})
