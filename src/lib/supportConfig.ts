import { getOptionalEnv } from '@revolyutsiya/toolkit'
import { PolicyViolationError } from './hubPolicies'
import { resolveSupportMonthlyGoalStars } from './supportMonthlyGoal'

export const DEFAULT_SUPPORT_STARS_PRESETS = [50, 100, 250] as const

export type SupportPaymentsMode = 'live' | 'preview'

export type SupportConfig = {
  enabled: boolean
  starsEnabled: boolean
  starsPresets: number[]
  monthlyGoalStars: number
  paymentsMode: SupportPaymentsMode
}

export type SupportPublicConfig = {
  enabled: boolean
  starsEnabled: boolean
  starsPresets: number[]
  monthlyGoalStars: number
  paymentsMode: SupportPaymentsMode
}

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value === '') {
    return fallback
  }
  return value === 'true' || value === '1'
}

export const parseSupportPresets = (
  value: string | undefined,
  fallback: readonly number[],
): number[] => {
  if (!value?.trim()) {
    return [...fallback]
  }

  const parsed = value
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((amount) => Number.isFinite(amount) && amount > 0)

  return parsed.length > 0 ? parsed : [...fallback]
}

let cachedConfig: SupportConfig | null = null

export const resolveSupportPaymentsMode = (): SupportPaymentsMode => {
  const explicit = getOptionalEnv('TR_SUPPORT_PAYMENTS_MODE')?.trim()
  if (explicit === 'preview' || explicit === 'live') {
    return explicit
  }

  return 'live'
}

export const assertSupportPaymentsLive = (): void => {
  if (resolveSupportPaymentsMode() === 'preview') {
    throw new PolicyViolationError('В демо списание недоступно — платежи только для просмотра', 403)
  }
}

export const getSupportConfig = (): SupportConfig => {
  if (cachedConfig) {
    return cachedConfig
  }

  const featureEnabled = parseBoolean(getOptionalEnv('TR_FEATURE_SUPPORT'), false)
  const starsEnabled =
    featureEnabled && parseBoolean(getOptionalEnv('TR_SUPPORT_STARS_ENABLED'), false)
  const starsPresets = parseSupportPresets(
    getOptionalEnv('TR_SUPPORT_STARS_PRESETS'),
    DEFAULT_SUPPORT_STARS_PRESETS,
  )
  const monthlyGoalStars = resolveSupportMonthlyGoalStars(
    getOptionalEnv('TR_SUPPORT_MONTHLY_GOAL_STARS'),
  )
  const paymentsMode = resolveSupportPaymentsMode()

  cachedConfig = {
    enabled: starsEnabled,
    starsEnabled,
    starsPresets,
    monthlyGoalStars,
    paymentsMode,
  }

  return cachedConfig
}

export const getSupportPublicConfig = (): SupportPublicConfig => {
  const config = getSupportConfig()
  return {
    enabled: config.enabled,
    starsEnabled: config.starsEnabled,
    starsPresets: config.starsPresets,
    monthlyGoalStars: config.monthlyGoalStars,
    paymentsMode: config.paymentsMode,
  }
}

export const isSupportAmountAllowed = (amount: number, presets: number[]): boolean =>
  Number.isInteger(amount) && amount > 0 && presets.includes(amount)

export const clearSupportConfigCacheForTests = (): void => {
  cachedConfig = null
}
