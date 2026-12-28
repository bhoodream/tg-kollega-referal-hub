import { getEnv, getOptionalEnv } from '@revolyutsiya/toolkit'
import { ensureInitDataSignatureParam } from './initDataSignatureParam'
import {
  DEFAULT_CONTENT_LIMITS,
  DEFAULT_QUOTA_LIMITS,
  DEFAULT_RATE_LIMITS,
  type ContentLimits,
  type HubFeatures,
  type HubPolicies,
  type QuotaLimits,
} from './hubPolicies'
import type { HubStatusBadge } from './headerBadges'
import { createHubStatusBadge } from './headerBadges'
import type { StatusBadgeTone } from './statusStyles'
import {
  DEFAULT_SUPPORT_STARS_PRESETS,
  getSupportPublicConfig,
  type SupportPublicConfig,
} from './supportConfig'
import { parseAllowedCvHosts } from './cvUrlAllowlist'

// Temporary app modes removed — community launch uses normal only.
export type AppMode = 'normal'

export type HubConfig = {
  telegram: {
    botToken: string
    chatId: string
    webAppUrl: string
    miniappUrl: string
  }
  branding: {
    name: string
    tagline: string
    greeting: string
  }
  features: HubFeatures
  policies: HubPolicies
  allowedCvHosts: string[]
  appMode: AppMode
  readonly: boolean
  statusBadge?: HubStatusBadge
  devInitData?: string
}

const parsePositiveInt = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback
  }
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value === '') {
    return fallback
  }
  return value === 'true' || value === '1'
}

const buildPolicies = (): HubPolicies => ({
  content: {
    title: parsePositiveInt(getOptionalEnv('TR_MAX_TITLE_LENGTH'), DEFAULT_CONTENT_LIMITS.title),
    referralBonus: parsePositiveInt(
      getOptionalEnv('TR_MAX_REFERRAL_BONUS_LENGTH'),
      DEFAULT_CONTENT_LIMITS.referralBonus,
    ),
    interviewNotes: parsePositiveInt(
      getOptionalEnv('TR_MAX_INTERVIEW_NOTES_LENGTH'),
      DEFAULT_CONTENT_LIMITS.interviewNotes,
    ),
    url: parsePositiveInt(getOptionalEnv('TR_MAX_URL_LENGTH'), DEFAULT_CONTENT_LIMITS.url),
    requestMessage: parsePositiveInt(
      getOptionalEnv('TR_MAX_REQUEST_MESSAGE_LENGTH'),
      DEFAULT_CONTENT_LIMITS.requestMessage,
    ),
    feedbackText: parsePositiveInt(
      getOptionalEnv('TR_MAX_FEEDBACK_TEXT_LENGTH'),
      DEFAULT_CONTENT_LIMITS.feedbackText,
    ),
    headline: parsePositiveInt(
      getOptionalEnv('TR_MAX_HEADLINE_LENGTH'),
      DEFAULT_CONTENT_LIMITS.headline,
    ),
    dictionaryName: parsePositiveInt(
      getOptionalEnv('TR_MAX_DICTIONARY_NAME_LENGTH'),
      DEFAULT_CONTENT_LIMITS.dictionaryName,
    ),
    skillsCount: parsePositiveInt(
      getOptionalEnv('TR_MAX_SKILLS_COUNT'),
      DEFAULT_CONTENT_LIMITS.skillsCount,
    ),
    experienceYearsMax: parsePositiveInt(
      getOptionalEnv('TR_MAX_EXPERIENCE_YEARS'),
      DEFAULT_CONTENT_LIMITS.experienceYearsMax,
    ),
  },
  quotas: {
    maxPublishedOpportunities: parsePositiveInt(
      getOptionalEnv('TR_MAX_PUBLISHED_OPPORTUNITIES'),
      DEFAULT_QUOTA_LIMITS.maxPublishedOpportunities,
    ),
    maxOpportunitiesPerDay: parsePositiveInt(
      getOptionalEnv('TR_MAX_OPPORTUNITIES_PER_DAY'),
      DEFAULT_QUOTA_LIMITS.maxOpportunitiesPerDay,
    ),
    maxReferralRequestsPerDay: parsePositiveInt(
      getOptionalEnv('TR_MAX_REFERRAL_REQUESTS_PER_DAY'),
      DEFAULT_QUOTA_LIMITS.maxReferralRequestsPerDay,
    ),
    maxActiveReferralRequests: parsePositiveInt(
      getOptionalEnv('TR_MAX_ACTIVE_REFERRAL_REQUESTS'),
      DEFAULT_QUOTA_LIMITS.maxActiveReferralRequests,
    ),
    maxDictionaryCreatesPerDay: parsePositiveInt(
      getOptionalEnv('TR_MAX_DICTIONARY_CREATES_PER_DAY'),
      DEFAULT_QUOTA_LIMITS.maxDictionaryCreatesPerDay,
    ),
    maxRoleChangesPerDay: parsePositiveInt(
      getOptionalEnv('TR_MAX_ROLE_CHANGES_PER_DAY'),
      DEFAULT_QUOTA_LIMITS.maxRoleChangesPerDay,
    ),
    opportunityDedupDays: parsePositiveInt(
      getOptionalEnv('TR_OPPORTUNITY_DEDUP_DAYS'),
      DEFAULT_QUOTA_LIMITS.opportunityDedupDays,
    ),
  },
  rateLimits: {
    read: parsePositiveInt(getOptionalEnv('TR_RATE_LIMIT_READ'), DEFAULT_RATE_LIMITS.read),
    mutation: parsePositiveInt(
      getOptionalEnv('TR_RATE_LIMIT_MUTATION'),
      DEFAULT_RATE_LIMITS.mutation,
    ),
    dictionary: parsePositiveInt(
      getOptionalEnv('TR_RATE_LIMIT_DICTIONARY'),
      DEFAULT_RATE_LIMITS.dictionary,
    ),
  },
  membershipCacheTtlSec: parsePositiveInt(getOptionalEnv('TR_MEMBERSHIP_CACHE_TTL_SEC'), 120),
})

let cachedConfig: HubConfig | null = null

export const assertProductionSafety = (): void => {
  const devInitData = getOptionalEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA')?.trim()
  if (!devInitData) {
    return
  }
  if (import.meta.env.PROD) {
    throw new Error('PUBLIC_DEV_TELEGRAM_INIT_DATA must not be set in production')
  }
}

const parseAppMode = (): AppMode => {
  const raw = getOptionalEnv('TR_APP_MODE')?.trim()
  if (!raw || raw.toLowerCase() === 'normal') {
    return 'normal'
  }

  const mode = raw.toLowerCase()
  if (mode === 'readonly' || mode === 'demo') {
    console.warn(
      `[hubConfig] TR_APP_MODE=${mode} removed; using normal. For payment preview set TR_SUPPORT_PAYMENTS_MODE=preview`,
    )
    return 'normal'
  }

  throw new Error(`TR_APP_MODE must be "normal" (got "${raw}")`)
}

const STATUS_BADGE_TONES: StatusBadgeTone[] = [
  'accent',
  'success',
  'warning',
  'danger',
  'muted',
  'beta',
]

const parseStatusBadgeTone = (value: string | undefined): StatusBadgeTone => {
  const tone = value?.trim().toLowerCase()
  if (tone && STATUS_BADGE_TONES.includes(tone as StatusBadgeTone)) {
    return tone as StatusBadgeTone
  }
  return 'accent'
}

const parseStatusBadge = (): HubStatusBadge | undefined => {
  const label = getOptionalEnv('TR_HUB_STATUS_BADGE')?.trim()
  if (!label) {
    return undefined
  }

  return createHubStatusBadge(
    label,
    parseStatusBadgeTone(getOptionalEnv('TR_HUB_STATUS_BADGE_TONE')),
  )
}

export const getHubConfig = (): HubConfig => {
  if (cachedConfig) {
    return cachedConfig
  }

  assertProductionSafety()

  const devInitData = getOptionalEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA')?.trim()
  const appMode = parseAppMode()
  const statusBadge = parseStatusBadge()
  const normalizedDevInitData = devInitData ? ensureInitDataSignatureParam(devInitData) : undefined

  cachedConfig = {
    telegram: {
      botToken: getEnv('TELEGRAM_BOT_TOKEN'),
      chatId: getEnv('TELEGRAM_CHAT_ID'),
      webAppUrl: getEnv('TELEGRAM_WEBAPP_URL'),
      miniappUrl: getOptionalEnv('TELEGRAM_MINIAPP_URL')?.trim() ?? '',
    },
    branding: {
      name: getEnv('TR_HUB_NAME', 'Коллега³'),
      tagline: getEnv('TR_HUB_TAGLINE', 'Три состояния бедолаги'),
      greeting: getEnv('TR_HUB_GREETING', 'Бывший · Настоящий · Будущий'),
    },
    features: {
      feedback: parseBoolean(getOptionalEnv('TR_FEATURE_FEEDBACK'), true),
      dictionaryCreate: parseBoolean(getOptionalEnv('TR_FEATURE_DICTIONARY_CREATE'), true),
      anonymousProfiles: parseBoolean(getOptionalEnv('TR_FEATURE_ANONYMOUS_PROFILES'), true),
      announcements: parseBoolean(getOptionalEnv('TR_FEATURE_ANNOUNCEMENTS'), true),
    },
    policies: buildPolicies(),
    allowedCvHosts: parseAllowedCvHosts(getOptionalEnv('TR_ALLOWED_CV_HOSTS')),
    appMode,
    readonly: false,
    ...(statusBadge ? { statusBadge } : {}),
    ...(normalizedDevInitData ? { devInitData: normalizedDevInitData } : {}),
  }

  return cachedConfig
}

export const isDevMembershipBypassEnabled = (): boolean =>
  !import.meta.env.PROD && Boolean(getHubConfig().devInitData)

export const clearHubConfigCacheForTests = (): void => {
  cachedConfig = null
}

export type HubBranding = HubConfig['branding']

export type HubPublicPolicies = {
  content: ContentLimits
  quotas: QuotaLimits
}

export type HubPublicConfig = {
  branding: HubBranding
  appMode: AppMode
  readonly: boolean
  statusBadge?: HubStatusBadge
  policies: HubPublicPolicies
  support: SupportPublicConfig
  allowedCvHosts?: string[]
}

export const getDefaultHubPublicPolicies = (): HubPublicPolicies => ({
  content: { ...DEFAULT_CONTENT_LIMITS },
  quotas: { ...DEFAULT_QUOTA_LIMITS },
})

export const getDefaultSupportPublicConfig = (): SupportPublicConfig => ({
  enabled: false,
  starsEnabled: false,
  starsPresets: [...DEFAULT_SUPPORT_STARS_PRESETS],
  monthlyGoalStars: 0,
  paymentsMode: 'live',
})

export const getHubBranding = (): HubBranding => getHubConfig().branding

export const getHubPublicConfig = async (): Promise<HubPublicConfig> => {
  const config = getHubConfig()
  return {
    branding: config.branding,
    appMode: config.appMode,
    readonly: false,
    ...(config.statusBadge ? { statusBadge: config.statusBadge } : {}),
    policies: {
      content: config.policies.content,
      quotas: config.policies.quotas,
    },
    support: getSupportPublicConfig(),
    allowedCvHosts: config.allowedCvHosts,
  }
}

export const resolveMemberScope = (): Record<string, unknown> => ({})
