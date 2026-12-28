import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  clearDemoInitDataCacheForTests,
  isDemoInitData,
  resolveDemoInitData,
} from './demoInitData'
import { clearHubConfigCacheForTests } from './hubConfig'

describe('isDemoInitData', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
    }
    clearHubConfigCacheForTests()
    clearDemoInitDataCacheForTests()
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    clearDemoInitDataCacheForTests()
  })

  it('always returns false after demo app mode removal', async () => {
    const initData = await resolveDemoInitData()
    await expect(isDemoInitData(initData)).resolves.toBe(false)
  })
})
