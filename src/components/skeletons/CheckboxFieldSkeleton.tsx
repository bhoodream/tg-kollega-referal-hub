import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'

export const CheckboxFieldSkeleton: React.FC = () => (
  <div className="flex items-center gap-2" aria-hidden>
    <SkeletonBlock className="h-5 w-5 shrink-0 rounded-md" />
    <SkeletonBlock className="h-4 w-24" />
  </div>
)
