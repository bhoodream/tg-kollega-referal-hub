import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'
import { BadgeRowSkeleton } from './BadgeRowSkeleton'

export const MemberIdentitySkeleton: React.FC = () => (
  <div className="flex items-start gap-3" aria-hidden>
    <SkeletonBlock className="h-14 w-14 shrink-0 rounded-2xl" />
    <div className="min-w-0 flex-1 space-y-1.5">
      <SkeletonBlock className="h-5 w-full max-w-[70%]" />
      <SkeletonBlock className="h-4 w-full max-w-[45%]" />
      <SkeletonBlock className="h-4 w-full max-w-[60%]" />
      <div className="pt-0.5">
        <BadgeRowSkeleton count={5} />
      </div>
    </div>
  </div>
)
