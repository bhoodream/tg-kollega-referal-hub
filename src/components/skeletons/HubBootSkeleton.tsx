import React from 'react'
import { PAGE_GUTTER } from '../../lib/appUiTokens'
import {
  hubBootSkeletonProfile,
  LIST_SKELETON_PROFILES,
  type SectionListSkeletonConfig,
} from '../../lib/listSkeletonProfiles'
import type { AppTab } from '../../lib/constants'
import { AppSectionSkeleton } from './AppSectionSkeleton'
import { SectionListSkeleton } from './SectionListSkeleton'

type HubBootSkeletonProps = {
  tab?: AppTab
  profile?: SectionListSkeletonConfig
}

export const HubBootSkeleton: React.FC<HubBootSkeletonProps> = ({
  tab = 'opportunities',
  profile,
}) => (
  <div className={`${PAGE_GUTTER} space-y-5 py-2`} aria-busy="true" aria-label="Загрузка…">
    <AppSectionSkeleton>
      <SectionListSkeleton {...(profile ?? hubBootSkeletonProfile(tab))} />
    </AppSectionSkeleton>
  </div>
)
