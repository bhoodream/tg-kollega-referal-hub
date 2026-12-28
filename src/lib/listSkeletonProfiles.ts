import type { AppTab } from './constants'

export type SectionListSkeletonConfig = {
  rows?: number
  trailing?: 'badge' | 'stars' | 'none'
  badgeCount?: number
}

/**
 * Single source of truth for paginated list skeleton shape.
 * Boot skeleton (`HubBootSkeleton`) and hub carousel `loadingContent` MUST use
 * the same profile key — otherwise users see a trailing badge count jump on load.
 */
export const LIST_SKELETON_PROFILES = {
  opportunities: { trailing: 'badge', badgeCount: 1 },
  requests: { trailing: 'badge', badgeCount: 1 },
  members: { trailing: 'badge', badgeCount: 4 },
  feedbackList: { trailing: 'stars' },
  feedbackHubMenu: { rows: 2, trailing: 'badge', badgeCount: 1 },
  homeHubMenu: { rows: 2, trailing: 'badge', badgeCount: 1 },
} as const satisfies Record<string, SectionListSkeletonConfig>

export type HubListSkeletonKey = 'opportunities' | 'requests' | 'members'

export const hubBootSkeletonProfile = (tab: AppTab): SectionListSkeletonConfig => {
  if (tab === 'home') {
    return LIST_SKELETON_PROFILES.homeHubMenu
  }

  return LIST_SKELETON_PROFILES[tab satisfies HubListSkeletonKey]
}
