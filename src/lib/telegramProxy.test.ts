import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearTelegramProxyConfigCacheForTests, getTelegramHttpsProxy } from './telegramProxy'

describe('getTelegramHttpsProxy', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearTelegramProxyConfigCacheForTests()
    process.env = { ...envBackup }
  })

  afterEach(() => {
    process.env = envBackup
    clearTelegramProxyConfigCacheForTests()
  })

  it('returns undefined when no proxy env vars are set', () => {
    delete process.env.TELEGRAM_HTTPS_PROXY
    delete process.env.HTTPS_PROXY
    delete process.env.HTTP_PROXY

    expect(getTelegramHttpsProxy()).toBeUndefined()
  })

  it('prefers TELEGRAM_HTTPS_PROXY over global proxy env vars', () => {
    process.env.TELEGRAM_HTTPS_PROXY = 'http://telegram-proxy:10809'
    process.env.HTTPS_PROXY = 'http://global:10809'
    process.env.HTTP_PROXY = 'http://global-http:10809'

    expect(getTelegramHttpsProxy()).toBe('http://telegram-proxy:10809')
  })

  it('falls back to HTTPS_PROXY then HTTP_PROXY', () => {
    delete process.env.TELEGRAM_HTTPS_PROXY
    process.env.HTTPS_PROXY = 'http://global-https:10809'
    process.env.HTTP_PROXY = 'http://global-http:10809'

    expect(getTelegramHttpsProxy()).toBe('http://global-https:10809')

    delete process.env.HTTPS_PROXY
    clearTelegramProxyConfigCacheForTests()
    expect(getTelegramHttpsProxy()).toBe('http://global-http:10809')
  })
})
