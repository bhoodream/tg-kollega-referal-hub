import React from 'react'
import { APP_SKELETON_CLASS, PAGE_GUTTER } from '../../lib/appUiTokens'
import { LIST_SKELETON_PROFILES } from '../../lib/listSkeletonProfiles'
import { AppSectionSkeleton } from './AppSectionSkeleton'
import { HubMenuSkeleton } from './SectionListSkeleton'

export const HomeHubBootSkeleton: React.FC = () => (
  <div className={`${PAGE_GUTTER} space-y-5 py-2`} aria-busy="true" aria-label="Загрузка…">
    <div className="flex flex-col items-center gap-2 px-2 py-5">
      <span className={`${APP_SKELETON_CLASS} h-3 w-24`} />
      <span className={`${APP_SKELETON_CLASS} h-10 w-16`} />
      <span className={`${APP_SKELETON_CLASS} h-3 w-36`} />
    </div>

    <div className="grid grid-cols-2 gap-2">
      <span className={`${APP_SKELETON_CLASS} h-[4.75rem] w-full rounded-2xl`} />
      <span className={`${APP_SKELETON_CLASS} h-[4.75rem] w-full rounded-2xl`} />
    </div>

    <AppSectionSkeleton>
      <HubMenuSkeleton {...LIST_SKELETON_PROFILES.homeHubMenu} />
    </AppSectionSkeleton>
    <AppSectionSkeleton>
      <HubMenuSkeleton {...LIST_SKELETON_PROFILES.feedbackHubMenu} />
    </AppSectionSkeleton>

    <AppSectionSkeleton>
      <div className="grid grid-cols-2 gap-2">
        <span className={`${APP_SKELETON_CLASS} h-[5.25rem] w-full rounded-2xl`} />
        <span className={`${APP_SKELETON_CLASS} h-[5.25rem] w-full rounded-2xl`} />
        <span className={`${APP_SKELETON_CLASS} h-[5.25rem] w-full rounded-2xl`} />
        <span className={`${APP_SKELETON_CLASS} h-[5.25rem] w-full rounded-2xl`} />
        <span className={`${APP_SKELETON_CLASS} col-span-2 h-[6.75rem] w-full rounded-2xl`} />
      </div>
    </AppSectionSkeleton>
  </div>
)
