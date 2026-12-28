import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { clearTelegramFetchAgentForTests } from '../lib/telegramFetch'
import { clearTelegramProxyConfigCacheForTests } from '../lib/telegramProxy'
import { sanitizeBuildTimeEnv } from './sanitizeBuildTimeEnv'

// Parallel file runs raise CPU contention; give async RTL queries more headroom.
configure({ asyncUtilTimeout: 5_000 })

// Host/CI proxy env sends telegramFetch through undici ProxyAgent, bypassing mocked
// globalThis.fetch (a stubbed 403 becomes a real-network 503). Module-level scrub runs
// before test files snapshot process.env; cache clears keep module state from leaking
// between tests. Proxy-specific tests set their env inside test bodies and stay green.
const PROXY_ENV_KEYS = [
  'TELEGRAM_HTTPS_PROXY',
  'HTTPS_PROXY',
  'https_proxy',
  'HTTP_PROXY',
  'http_proxy',
] as const

const deleteProxyEnv = (): void => {
  for (const key of PROXY_ENV_KEYS) {
    delete process.env[key]
  }
}

deleteProxyEnv()

sanitizeBuildTimeEnv()

beforeEach(() => {
  sanitizeBuildTimeEnv()
  deleteProxyEnv()
  clearTelegramProxyConfigCacheForTests()
  clearTelegramFetchAgentForTests()
  vi.stubEnv('PROD', false)
  vi.stubEnv('DEV', true)
  vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', '')
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
