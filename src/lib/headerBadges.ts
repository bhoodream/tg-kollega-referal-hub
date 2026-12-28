import type { AppIconName } from './appIconName'
import type { HubPublicConfig } from './hubConfig'
import type { StatusBadgeTone } from './statusStyles'

export type HubStatusBadge = {
  label: string
  tone: StatusBadgeTone
  icon?: AppIconName
}

export const STATUS_BADGE_TONE_ICON: Record<StatusBadgeTone, AppIconName> = {
  accent: 'Sparkles',
  success: 'CheckCircle2',
  warning: 'AlertCircle',
  danger: 'Ban',
  muted: 'FileText',
  beta: 'Beta',
  support: 'Coins',
  stars: 'Star',
}

export const resolveStatusBadgeIcon = (tone: StatusBadgeTone): AppIconName =>
  STATUS_BADGE_TONE_ICON[tone]

export const createHubStatusBadge = (label: string, tone: StatusBadgeTone): HubStatusBadge => ({
  label,
  tone,
  icon: resolveStatusBadgeIcon(tone),
})

export type HeaderBadgeSource = 'custom'

export const HEADER_BADGE_SOURCE_ICON: Record<HeaderBadgeSource, AppIconName> = {
  custom: 'Sparkles',
}

export type HeaderBadge = HubStatusBadge & {
  source: HeaderBadgeSource
}

export type HeaderBadgeChromeVariant = 'icon' | 'pill'

export type HeaderBadgeChromePresentation = HeaderBadge & {
  variant: HeaderBadgeChromeVariant
  displayLabel: string
}

const withStatusBadgeIcon = (badge: HubStatusBadge): HubStatusBadge => ({
  ...badge,
  icon: badge.icon ?? resolveStatusBadgeIcon(badge.tone),
})

export const resolveHeaderBadges = (
  config: Pick<HubPublicConfig, 'statusBadge' | 'appMode' | 'readonly'>,
): HeaderBadge[] => {
  const badges: HeaderBadge[] = []

  if (config.statusBadge) {
    badges.push({ ...withStatusBadgeIcon(config.statusBadge), source: 'custom' })
  }

  return badges
}

export const resolveHeaderBadgeShortLabel = (
  label: string,
  _source: HeaderBadgeSource,
): string => label

export const resolveHeaderBadgeChromePresentations = (
  config: Pick<HubPublicConfig, 'statusBadge' | 'appMode' | 'readonly'>,
): HeaderBadgeChromePresentation[] => {
  const badges = resolveHeaderBadges(config)

  return badges.map((badge) => ({
    ...badge,
    variant: 'pill' as const,
    displayLabel: badge.label,
  }))
}
