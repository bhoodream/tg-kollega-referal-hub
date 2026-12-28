import React from 'react'
import { AppCard } from '../ui/AppCard'
import { AppSectionSkeleton } from './AppSectionSkeleton'
import { DetailFieldSkeleton } from './DetailFieldSkeleton'
import { ListRowSkeleton } from './ListRowSkeleton'
import { MemberIdentitySkeleton } from './MemberIdentitySkeleton'
import { SkeletonBlock } from './SkeletonBlock'

export const MemberDetailSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Загрузка…">
    <AppCard>
      <MemberIdentitySkeleton />
    </AppCard>
    <AppCard>
      <div className="space-y-3">
        <SkeletonBlock className="h-5 w-24" />
        {Array.from({ length: 6 }, (_, index) => (
          <DetailFieldSkeleton key={index} />
        ))}
        <SkeletonBlock className="h-10 w-32" />
      </div>
    </AppCard>
    <AppSectionSkeleton>
      {Array.from({ length: 2 }, (_, index) => (
        <ListRowSkeleton key={index} index={index} trailing="none" />
      ))}
    </AppSectionSkeleton>
    <AppSectionSkeleton>
      {Array.from({ length: 2 }, (_, index) => (
        <ListRowSkeleton key={index} index={index} trailing="stars" />
      ))}
    </AppSectionSkeleton>
  </div>
)
