import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_SUPPORT_STARS_PRESETS,
  clearSupportConfigCacheForTests,
  getSupportConfig,
  getSupportPublicConfig,
  isSupportAmountAllowed,
  parseSupportPresets,
} from './supportConfig'

describe('parseSupportPresets', () => {
  it('parses comma-separated positive integers', () => {
    expect(parseSupportPresets('100, 300,500', DEFAULT_SUPPORT_STARS_PRESETS)).toEqual([
      100, 300, 500,
    ])
  })

  it('falls back when value is empty or invalid', () => {
    expect(parseSupportPresets(undefined, DEFAULT_SUPPORT_STARS_PRESETS)).toEqual([
      ...DEFAULT_SUPPORT_STARS_PRESETS,
    ])
    expect(parseSupportPresets('0,-1,abc', DEFAULT_SUPPORT_STARS_PRESETS)).toEqual([
      ...DEFAULT_SUPPORT_STARS_PRESETS,
    ])
  })
})

describe('getSupportConfig', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearSupportConfigCacheForTests()
    process.env = { ...envBackup }
    delete process.env.TR_FEATURE_SUPPORT
    delete process.env.TR_SUPPORT_STARS_ENABLED
    delete process.env.TR_SUPPORT_STARS_PRESETS
    delete process.env.TR_SUPPORT_MONTHLY_GOAL_STARS
    delete process.env.TR_SUPPORT_PAYMENTS_MODE
  })

  afterEach(() => {
    process.env = envBackup
    clearSupportConfigCacheForTests()
  })

  it('enables stars support from the feature flag and the stars flag', () => {
    process.env.TR_FEATURE_SUPPORT = 'true'
    process.env.TR_SUPPORT_STARS_ENABLED = 'true'
    clearSupportConfigCacheForTests()

    expect(getSupportConfig()).toEqual({
      enabled: true,
      starsEnabled: true,
      starsPresets: [50, 100, 250],
      monthlyGoalStars: 0,
      paymentsMode: 'live',
    })
  })

  it('keeps support disabled when the stars flag is off', () => {
    process.env.TR_FEATURE_SUPPORT = 'true'
    process.env.TR_SUPPORT_STARS_ENABLED = 'false'
    clearSupportConfigCacheForTests()

    const config = getSupportConfig()
    expect(config.enabled).toBe(false)
    expect(config.starsEnabled).toBe(false)
  })

  it('reads monthly goal stars from env and defaults to 0', () => {
    process.env.TR_SUPPORT_MONTHLY_GOAL_STARS = '250'
    clearSupportConfigCacheForTests()
    expect(getSupportConfig().monthlyGoalStars).toBe(250)

    delete process.env.TR_SUPPORT_MONTHLY_GOAL_STARS
    clearSupportConfigCacheForTests()
    expect(getSupportConfig().monthlyGoalStars).toBe(0)
  })

  it('treats blank, zero, negative, and garbage monthly goals as 0', () => {
    for (const value of ['0', '-5', 'abc']) {
      process.env.TR_SUPPORT_MONTHLY_GOAL_STARS = value
      clearSupportConfigCacheForTests()
      expect(getSupportConfig().monthlyGoalStars).toBe(0)
    }
  })

  it('exposes a stars-only public config', () => {
    process.env.TR_FEATURE_SUPPORT = 'true'
    process.env.TR_SUPPORT_STARS_ENABLED = 'true'
    process.env.TR_SUPPORT_STARS_PRESETS = '25,75'
    process.env.TR_SUPPORT_MONTHLY_GOAL_STARS = '250'
    clearSupportConfigCacheForTests()

    expect(getSupportPublicConfig()).toEqual({
      enabled: true,
      starsEnabled: true,
      starsPresets: [25, 75],
      monthlyGoalStars: 250,
      paymentsMode: 'live',
    })
    expect(getSupportPublicConfig()).not.toHaveProperty('rubPresets')
    expect(getSupportPublicConfig()).not.toHaveProperty('monthlyGoalRub')
  })
})

describe('isSupportAmountAllowed', () => {
  it('accepts only listed presets', () => {
    expect(isSupportAmountAllowed(100, [100, 300, 500])).toBe(true)
    expect(isSupportAmountAllowed(250, [100, 300, 500])).toBe(false)
  })
})
