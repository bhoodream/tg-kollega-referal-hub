import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'

export const DetailFieldSkeleton: React.FC = () => (
  <div aria-hidden>
    <SkeletonBlock className="h-3 w-20" />
    <SkeletonBlock className="mt-0.5 h-4 w-full max-w-[85%]" />
  </div>
)
