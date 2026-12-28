import React from 'react'
import { AppCard } from '../ui/AppCard'
import { AppCardHeaderSkeleton } from './AppCardHeaderSkeleton'
import { DetailFieldSkeleton } from './DetailFieldSkeleton'
import { SkeletonBlock } from './SkeletonBlock'

export const OpportunityDetailSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Загрузка…">
    <AppCard>
      <div className="space-y-3">
        <AppCardHeaderSkeleton />
        {Array.from({ length: 5 }, (_, index) => (
          <DetailFieldSkeleton key={index} />
        ))}
      </div>
    </AppCard>
    <div className="flex flex-wrap gap-2" aria-hidden>
      <SkeletonBlock className="h-10 w-32" />
      <SkeletonBlock className="h-10 w-28" />
    </div>
  </div>
)
