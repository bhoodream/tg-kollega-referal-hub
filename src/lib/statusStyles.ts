import type { AppIconName } from './appIconName'
import type { MemberRole, OpportunityStatus, ReferralRequestStatus, SearchStatus } from './types'
import {
  OPPORTUNITY_STATUS_LABELS,
  REFERRAL_REQUEST_STATUS_LABELS,
  SEARCH_STATUS_LABELS,
} from './uiLabels'

export type StatusBadgeTone =
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted'
  | 'beta'
  | 'support'
  | 'stars'

const TONE_CLASS: Record<StatusBadgeTone, string> = {
  accent: 'border-accent/40 bg-accent/15 text-accent',
  success: 'border-success/40 bg-success/15 text-success',
  warning: 'border-warning/40 bg-warning/15 text-warning',
  danger: 'border-danger/40 bg-danger/15 text-danger',
  muted: 'border-border/60 bg-surface text-ink-muted',
  beta: 'border-warning/40 bg-warning/15 text-warning',
  support: 'border-support/40 bg-support/15 text-support',
  stars: 'border-amber-400/35 bg-amber-400/12 text-amber-500',
}

const HEADER_TONE_CLASS: Record<StatusBadgeTone, string> = {
  accent: 'border-accent/45 bg-accent/15 text-accent',
  success: 'border-success/45 bg-success/15 text-success',
  warning: 'border-warning/45 bg-warning/15 text-warning',
  danger: 'border-danger/45 bg-danger/15 text-danger',
  muted: 'border-border/60 bg-surface text-ink-muted',
  beta: 'border-warning/45 bg-warning/15 text-warning',
  support: 'border-support/45 bg-support/15 text-support',
  stars: 'border-amber-400/40 bg-amber-400/12 text-amber-500',
}

export const statusBadgeClass = (tone: StatusBadgeTone): string =>
  `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium leading-4 ${TONE_CLASS[tone]}`

export const statusIconBadgeClass = (tone: StatusBadgeTone): string =>
  `inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${TONE_CLASS[tone]}`

export const MEMBER_ROLE_ICONS: Record<MemberRole, AppIconName> = {
  candidate: 'User',
  referrer: 'UserCheck',
  both: 'Users',
}

export type MemberSearchSignalStatus = Extract<SearchStatus, 'active' | 'passive' | 'hiring'>

export const MEMBER_SEARCH_SIGNAL_TONE: Record<MemberSearchSignalStatus, StatusBadgeTone> = {
  active: 'success',
  passive: 'warning',
  hiring: 'accent',
}

export const MEMBER_SEARCH_SIGNAL_ICON: Record<MemberSearchSignalStatus, AppIconName> = {
  active: 'Search',
  passive: 'Eye',
  hiring: 'Briefcase',
}

export const resolveMemberSearchSignalPresentation = (
  status: SearchStatus | null | undefined,
): { tone: StatusBadgeTone; icon: AppIconName; label: string } | null => {
  if (!status || status === 'hired') {
    return null
  }

  if (status !== 'active' && status !== 'passive' && status !== 'hiring') {
    return null
  }

  return {
    tone: MEMBER_SEARCH_SIGNAL_TONE[status],
    icon: MEMBER_SEARCH_SIGNAL_ICON[status],
    label: SEARCH_STATUS_LABELS[status],
  }
}

export const headerBadgeClass = (tone: StatusBadgeTone): string =>
  `inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium leading-none ${HEADER_TONE_CLASS[tone]}`

export const modeBarBadgeClass = (tone: StatusBadgeTone): string =>
  `inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-4 ${HEADER_TONE_CLASS[tone]}`

export const headerIconBadgeClass = (tone: StatusBadgeTone): string =>
  `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${HEADER_TONE_CLASS[tone]}`

export const OPPORTUNITY_STATUS_TONE: Record<OpportunityStatus, StatusBadgeTone> = {
  draft: 'warning',
  published: 'success',
  archived: 'muted',
}

export const OPPORTUNITY_STATUS_ICON: Record<OpportunityStatus, AppIconName> = {
  draft: 'FileText',
  published: 'CheckCircle2',
  archived: 'Inbox',
}

export const REFERRAL_REQUEST_STATUS_TONE: Record<ReferralRequestStatus, StatusBadgeTone> = {
  new: 'accent',
  seen: 'warning',
  referred: 'success',
  rejected: 'danger',
  completed: 'success',
  withdrawn: 'muted',
}

export const matchBadgeClass = (): string =>
  'inline-flex items-center gap-1 rounded-full border border-match/40 bg-match/15 px-2 py-0.5 text-[11px] font-medium leading-4 text-match-strong shrink-0'

export type RequestActionConfig = {
  status: ReferralRequestStatus
  label: string
  icon: AppIconName
  tone: StatusBadgeTone
}

export const INCOMING_REQUEST_ACTIONS: RequestActionConfig[] = [
  { status: 'seen', label: 'Просмотрено', icon: 'Eye', tone: 'warning' },
  { status: 'referred', label: 'Реферал дан', icon: 'UserCheck', tone: 'success' },
  { status: 'rejected', label: 'Отклонить', icon: 'Ban', tone: 'danger' },
  { status: 'completed', label: 'Завершить', icon: 'CheckCircle2', tone: 'success' },
]

const incomingStatusIcons = Object.fromEntries(
  INCOMING_REQUEST_ACTIONS.map(({ status, icon }) => [status, icon]),
) as Pick<Record<ReferralRequestStatus, AppIconName>, 'seen' | 'referred' | 'rejected' | 'completed'>

export const REFERRAL_REQUEST_STATUS_ICON: Record<ReferralRequestStatus, AppIconName> = {
  new: 'Send',
  withdrawn: 'X',
  ...incomingStatusIcons,
}

export type StatusBadgeKind = 'opportunity' | 'request'

type StatusBadgeMaps<Status extends string> = {
  tone: Record<Status, StatusBadgeTone>
  icon: Record<Status, AppIconName>
  label: Record<Status, string>
}

export const STATUS_BADGE_REGISTRY: {
  opportunity: StatusBadgeMaps<OpportunityStatus>
  request: StatusBadgeMaps<ReferralRequestStatus>
} = {
  opportunity: {
    tone: OPPORTUNITY_STATUS_TONE,
    icon: OPPORTUNITY_STATUS_ICON,
    label: OPPORTUNITY_STATUS_LABELS,
  },
  request: {
    tone: REFERRAL_REQUEST_STATUS_TONE,
    icon: REFERRAL_REQUEST_STATUS_ICON,
    label: REFERRAL_REQUEST_STATUS_LABELS,
  },
}

export const resolveStatusBadgePresentation = <K extends StatusBadgeKind>(
  kind: K,
  status: K extends 'opportunity' ? OpportunityStatus : ReferralRequestStatus,
): {
  tone: StatusBadgeTone
  icon: AppIconName
  label: string
} => {
  const maps = STATUS_BADGE_REGISTRY[kind]
  const key = status as keyof typeof maps.tone
  return {
    tone: maps.tone[key],
    icon: maps.icon[key],
    label: maps.label[key],
  }
}

export const OUTGOING_REQUEST_ACTION_CLASS: Record<string, string> = {
  completed: 'text-success hover:bg-success/10',
  withdrawn: 'text-danger hover:bg-danger/10',
}

export const requestActionButtonClass = (tone: StatusBadgeTone): string => {
  const toneClass: Record<StatusBadgeTone, string> = {
    accent: 'text-accent hover:bg-accent/10',
    success: 'text-success hover:bg-success/10',
    warning: 'text-warning hover:bg-warning/10',
    danger: 'text-danger hover:bg-danger/10',
    muted: 'text-ink-muted hover:bg-surface',
    beta: 'text-warning hover:bg-warning/10',
    support: 'text-support hover:bg-support/10',
    stars: 'text-amber-500 hover:bg-amber-400/10',
  }
  return toneClass[tone]
}
