import React from 'react'
import { AppCard } from '../ui/AppCard'
import { AppCardHeaderSkeleton } from './AppCardHeaderSkeleton'
import { SkeletonBlock } from './SkeletonBlock'
import { TextareaFieldSkeleton } from './TextareaFieldSkeleton'

export const RequestDetailSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Загрузка…">
    <SkeletonBlock className="h-12 w-full rounded-2xl" />
    <AppCard>
      <div className="space-y-3">
        <AppCardHeaderSkeleton />
        <TextareaFieldSkeleton />
      </div>
    </AppCard>
    <div className="flex flex-wrap gap-2" aria-hidden>
      <SkeletonBlock className="h-10 w-28" />
      <SkeletonBlock className="h-10 w-24" />
      <SkeletonBlock className="h-10 w-32" />
    </div>
  </div>
)
