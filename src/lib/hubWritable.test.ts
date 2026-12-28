import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { assertHubWritable } from './hubWritable'
import { clearHubConfigCacheForTests } from './hubConfig'

describe('assertHubWritable', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: 'token',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
    }
    clearHubConfigCacheForTests()
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
  })

  it('allows writes (demo/readonly modes removed)', () => {
    process.env.TR_APP_MODE = 'demo'
    clearHubConfigCacheForTests()
    expect(() => assertHubWritable()).not.toThrow()
  })
})
