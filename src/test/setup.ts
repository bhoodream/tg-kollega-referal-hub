import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { sanitizeBuildTimeEnv } from './sanitizeBuildTimeEnv'

// Parallel file runs raise CPU contention; give async RTL queries more headroom.
configure({ asyncUtilTimeout: 5_000 })

sanitizeBuildTimeEnv()

beforeEach(() => {
  sanitizeBuildTimeEnv()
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
