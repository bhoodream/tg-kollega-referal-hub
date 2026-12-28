import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'

export const StarRatingSkeleton: React.FC = () => (
  <div className="flex gap-1" aria-hidden>
    {Array.from({ length: 5 }, (_, index) => (
      <SkeletonBlock key={index} className="h-5 w-5 shrink-0 rounded-full" />
    ))}
  </div>
)
