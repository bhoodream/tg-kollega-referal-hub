import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearHubConfigCacheForTests } from './hubConfig'
import {
  assertRateLimit,
  checkRateLimit,
  RateLimitError,
  resetRateLimitStoreForTests,
} from './rateLimit'

describe('rateLimit', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: 'token',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
      TR_RATE_LIMIT_READ: '2',
    }
    clearHubConfigCacheForTests()
    resetRateLimitStoreForTests()
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    resetRateLimitStoreForTests()
  })

  it('allows requests within limit', () => {
    expect(checkRateLimit(42, 'read').allowed).toBe(true)
    expect(checkRateLimit(42, 'read').allowed).toBe(true)
  })

  it('blocks requests over limit', () => {
    checkRateLimit(42, 'read')
    checkRateLimit(42, 'read')
    const third = checkRateLimit(42, 'read')
    expect(third.allowed).toBe(false)
    expect(third.retryAfterSec).toBe(60)
  })

  it('assertRateLimit throws RateLimitError', () => {
    assertRateLimit(99, 'read')
    assertRateLimit(99, 'read')
    expect(() => assertRateLimit(99, 'read')).toThrow(RateLimitError)
  })
})
