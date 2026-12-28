import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'

type BadgeRowSkeletonProps = {
  count?: number
}

export const BadgeRowSkeleton: React.FC<BadgeRowSkeletonProps> = ({ count = 2 }) => (
  <div className="flex flex-wrap gap-1.5" aria-hidden>
    {Array.from({ length: count }, (_, index) => (
      <SkeletonBlock key={index} className="h-6 w-20 rounded-full" />
    ))}
  </div>
)
