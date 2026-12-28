import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearDemoInitDataCacheForTests } from './demoInitData'
import {
  clearHubConfigCacheForTests,
  getDefaultSupportPublicConfig,
  getHubBranding,
  getHubConfig,
  getHubPublicConfig,
} from './hubConfig'
import { DEFAULT_CONTENT_LIMITS, DEFAULT_QUOTA_LIMITS } from './hubPolicies'
import { DEFAULT_SUPPORT_STARS_PRESETS, clearSupportConfigCacheForTests } from './supportConfig'

describe('getHubConfig', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearHubConfigCacheForTests()
    clearSupportConfigCacheForTests()
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: 'token',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
      TR_HUB_NAME: 'Test Hub',
      TR_HUB_TAGLINE: 'Test tagline',
      TR_HUB_GREETING: 'A · B · C',
      TR_MAX_PUBLISHED_OPPORTUNITIES: '5',
      TR_FEATURE_FEEDBACK: 'false',
    }
    vi.stubEnv('PROD', false)
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    clearSupportConfigCacheForTests()
    clearDemoInitDataCacheForTests()
    vi.unstubAllEnvs()
  })

  it('loads branding and feature flags from env', () => {
    const config = getHubConfig()
    expect(config.branding.name).toBe('Test Hub')
    expect(config.branding.tagline).toBe('Test tagline')
    expect(config.branding.greeting).toBe('A · B · C')
    expect(getHubBranding()).toEqual(config.branding)
    expect(config.features.feedback).toBe(false)
    expect(config.policies.quotas.maxPublishedOpportunities).toBe(5)
  })

  describe('TR_FEATURE_ANNOUNCEMENTS', () => {
    const truthyEnvValues = [undefined, '', 'true', '1']
    const falsyEnvValues = ['false', '0', 'no']

    it.each(truthyEnvValues)('enables announcements when env is %p', (raw) => {
      if (raw === undefined) {
        delete process.env.TR_FEATURE_ANNOUNCEMENTS
      } else {
        process.env.TR_FEATURE_ANNOUNCEMENTS = raw
      }
      clearHubConfigCacheForTests()
      expect(getHubConfig().features.announcements).toBe(true)
    })

    it.each(falsyEnvValues)('disables announcements when env is %p', (raw) => {
      process.env.TR_FEATURE_ANNOUNCEMENTS = raw
      clearHubConfigCacheForTests()
      expect(getHubConfig().features.announcements).toBe(false)
    })
  })

  it('uses defaults when env overrides are missing', () => {
    delete process.env.TR_MAX_PUBLISHED_OPPORTUNITIES
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.policies.quotas.maxPublishedOpportunities).toBe(
      DEFAULT_QUOTA_LIMITS.maxPublishedOpportunities,
    )
    expect(config.policies.content.title).toBe(DEFAULT_CONTENT_LIMITS.title)
  })

  it('coerces legacy readonly mode to normal', () => {
    process.env.TR_APP_MODE = 'readonly'
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.appMode).toBe('normal')
    expect(config.readonly).toBe(false)
  })

  it('uses normal mode when TR_APP_MODE is normal', () => {
    process.env.TR_APP_MODE = 'normal'
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.appMode).toBe('normal')
    expect(config.readonly).toBe(false)
  })

  it('defaults to normal mode when TR_APP_MODE is unset', () => {
    delete process.env.TR_APP_MODE
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.appMode).toBe('normal')
    expect(config.readonly).toBe(false)
  })

  it('throws when TR_APP_MODE is invalid', () => {
    process.env.TR_APP_MODE = 'read-only'
    clearHubConfigCacheForTests()
    expect(() => getHubConfig()).toThrow('TR_APP_MODE must be "normal" (got "read-only")')
  })

  it('coerces legacy demo mode to normal', () => {
    process.env.TR_APP_MODE = 'demo'
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.appMode).toBe('normal')
    expect(config.readonly).toBe(false)
  })

  it('loads devInitData from import.meta.env when process.env is unset', () => {
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
    vi.stubEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA', 'auth_date=1&hash=abc')
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.devInitData).toBe('auth_date=1&signature=&hash=abc')
  })

  it('loads optional status badge from env', () => {
    process.env.TR_HUB_STATUS_BADGE = 'бета'
    process.env.TR_HUB_STATUS_BADGE_TONE = 'beta'
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.statusBadge).toEqual({ label: 'бета', tone: 'beta', icon: 'Beta' })
  })

  it('omits status badge when env is empty', () => {
    delete process.env.TR_HUB_STATUS_BADGE
    delete process.env.TR_HUB_STATUS_BADGE_TONE
    clearHubConfigCacheForTests()
    const config = getHubConfig()
    expect(config.statusBadge).toBeUndefined()
  })

  it('loads allowed cv hosts from TR_ALLOWED_CV_HOSTS', () => {
    process.env.TR_ALLOWED_CV_HOSTS = 'hh.ru, cv.example.org'
    clearHubConfigCacheForTests()
    expect(getHubConfig().allowedCvHosts).toEqual(['hh.ru', 'cv.example.org'])
  })

  it('uses the default cv host allowlist when TR_ALLOWED_CV_HOSTS is unset', () => {
    delete process.env.TR_ALLOWED_CV_HOSTS
    clearHubConfigCacheForTests()
    expect(getHubConfig().allowedCvHosts).toEqual(
      expect.arrayContaining(['hh.ru', 'linkedin.com']),
    )
  })
})

describe('getHubPublicConfig', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
    }
    clearHubConfigCacheForTests()
    clearSupportConfigCacheForTests()
    clearDemoInitDataCacheForTests()
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
    clearSupportConfigCacheForTests()
    clearDemoInitDataCacheForTests()
  })

  it('omits demoInitData after demo mode removal', async () => {
    process.env.TR_APP_MODE = 'demo'
    clearHubConfigCacheForTests()

    const config = await getHubPublicConfig()
    expect(config.appMode).toBe('normal')
    expect(config.readonly).toBe(false)
    expect('demoInitData' in config).toBe(false)
  })

  it('includes public policies from hub config', async () => {
    process.env.TR_MAX_PUBLISHED_OPPORTUNITIES = '7'
    process.env.TR_MAX_TITLE_LENGTH = '99'
    process.env.TR_HUB_STATUS_BADGE = 'альфа'
    clearHubConfigCacheForTests()

    const config = await getHubPublicConfig()
    expect(config.policies.quotas.maxPublishedOpportunities).toBe(7)
    expect(config.policies.content.title).toBe(99)
    expect(config.statusBadge).toEqual({ label: 'альфа', tone: 'accent', icon: 'Sparkles' })
    expect(Object.keys(config.policies)).toEqual(['content', 'quotas'])
  })

  it('includes the cv host allowlist in public config', async () => {
    process.env.TR_ALLOWED_CV_HOSTS = 'hh.ru,linkedin.com'
    clearHubConfigCacheForTests()

    const config = await getHubPublicConfig()
    expect(config.allowedCvHosts).toEqual(['hh.ru', 'linkedin.com'])
  })

  it('includes a stars-only public support config', async () => {
    process.env.TR_FEATURE_SUPPORT = 'true'
    process.env.TR_SUPPORT_STARS_ENABLED = 'true'
    clearHubConfigCacheForTests()
    clearSupportConfigCacheForTests()

    const config = await getHubPublicConfig()
    expect(config.support).toEqual({
      enabled: true,
      starsEnabled: true,
      starsPresets: [...DEFAULT_SUPPORT_STARS_PRESETS],
      monthlyGoalStars: 0,
      paymentsMode: 'live',
    })
  })

  it('defaults public support config to stars presets and no monthly goal', () => {
    expect(getDefaultSupportPublicConfig()).toEqual({
      enabled: false,
      starsEnabled: false,
      starsPresets: [50, 100, 250],
      monthlyGoalStars: 0,
      paymentsMode: 'live',
    })
  })
})

describe('assertProductionSafety', () => {
  afterEach(() => {
    clearHubConfigCacheForTests()
    vi.unstubAllEnvs()
    delete process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA
  })

  it('throws when dev init data is set in production', async () => {
    process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA = 'dev'
    process.env.TELEGRAM_BOT_TOKEN = 'token'
    process.env.TELEGRAM_CHAT_ID = '-1'
    process.env.TELEGRAM_WEBAPP_URL = 'https://example.com'
    vi.stubEnv('PROD', true)

    const { assertProductionSafety } = await import('./hubConfig')
    expect(() => assertProductionSafety()).toThrow(
      'PUBLIC_DEV_TELEGRAM_INIT_DATA must not be set in production',
    )
  })
})
