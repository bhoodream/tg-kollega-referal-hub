import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PolicyViolationError } from './hubPolicies'
import {
  assertSupportPaymentsLive,
  clearSupportConfigCacheForTests,
  getSupportConfig,
  getSupportPublicConfig,
  resolveSupportPaymentsMode,
} from './supportConfig'

describe('resolveSupportPaymentsMode', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearSupportConfigCacheForTests()
    process.env = { ...envBackup }
    delete process.env.TR_SUPPORT_PAYMENTS_MODE
  })

  afterEach(() => {
    process.env = envBackup
    clearSupportConfigCacheForTests()
  })

  it('defaults to live', () => {
    expect(resolveSupportPaymentsMode()).toBe('live')
  })

  it('honors explicit TR_SUPPORT_PAYMENTS_MODE', () => {
    process.env.TR_SUPPORT_PAYMENTS_MODE = 'preview'
    expect(resolveSupportPaymentsMode()).toBe('preview')
    process.env.TR_SUPPORT_PAYMENTS_MODE = 'live'
    expect(resolveSupportPaymentsMode()).toBe('live')
  })
})

describe('assertSupportPaymentsLive', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearSupportConfigCacheForTests()
    process.env = { ...envBackup }
    delete process.env.TR_SUPPORT_PAYMENTS_MODE
  })

  afterEach(() => {
    process.env = envBackup
    clearSupportConfigCacheForTests()
  })

  it('throws in preview mode', () => {
    process.env.TR_SUPPORT_PAYMENTS_MODE = 'preview'
    expect(() => assertSupportPaymentsLive()).toThrow(PolicyViolationError)
    try {
      assertSupportPaymentsLive()
    } catch (error) {
      expect(error).toBeInstanceOf(PolicyViolationError)
      expect((error as PolicyViolationError).statusCode).toBe(403)
    }
  })

  it('passes in live mode', () => {
    process.env.TR_SUPPORT_PAYMENTS_MODE = 'live'
    expect(() => assertSupportPaymentsLive()).not.toThrow()
  })
})

describe('getSupportPublicConfig paymentsMode', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearSupportConfigCacheForTests()
    process.env = { ...envBackup }
    delete process.env.TR_FEATURE_SUPPORT
    delete process.env.TR_SUPPORT_STARS_ENABLED
    delete process.env.TR_SUPPORT_PAYMENTS_MODE
  })

  afterEach(() => {
    process.env = envBackup
    clearSupportConfigCacheForTests()
  })

  it('exposes paymentsMode on public config', () => {
    process.env.TR_FEATURE_SUPPORT = 'true'
    process.env.TR_SUPPORT_STARS_ENABLED = 'true'
    process.env.TR_SUPPORT_PAYMENTS_MODE = 'preview'
    clearSupportConfigCacheForTests()

    expect(getSupportConfig().paymentsMode).toBe('preview')
    expect(getSupportPublicConfig()).toMatchObject({
      enabled: true,
      starsEnabled: true,
      paymentsMode: 'preview',
    })
  })
})
