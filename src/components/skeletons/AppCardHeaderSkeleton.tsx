import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'

export const AppCardHeaderSkeleton: React.FC = () => (
  <div className="flex items-start justify-between gap-3" aria-hidden>
    <div className="min-w-0 flex-1 space-y-1">
      <SkeletonBlock className="h-5 w-full max-w-[75%]" />
      <SkeletonBlock className="h-4 w-full max-w-[50%]" />
      <SkeletonBlock className="mt-1 h-3 w-32" />
    </div>
    <SkeletonBlock className="h-6 w-16 shrink-0 rounded-full" />
  </div>
)
