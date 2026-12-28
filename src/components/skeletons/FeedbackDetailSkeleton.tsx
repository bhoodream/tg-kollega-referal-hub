import React from 'react'
import { AppCard } from '../ui/AppCard'
import { AppCardHeaderSkeleton } from './AppCardHeaderSkeleton'
import { SkeletonBlock } from './SkeletonBlock'
import { StarRatingSkeleton } from './StarRatingSkeleton'

export const FeedbackDetailSkeleton: React.FC = () => (
  <div aria-busy="true" aria-label="Загрузка…">
    <AppCard>
      <div className="space-y-3">
        <AppCardHeaderSkeleton />
        <StarRatingSkeleton />
        <SkeletonBlock className="h-24 w-full" />
      </div>
    </AppCard>
  </div>
)
