import React from 'react'
import { AppCard } from '../ui/AppCard'
import { FormFieldSkeleton } from './FormFieldSkeleton'
import { MemberIdentitySkeleton } from './MemberIdentitySkeleton'
import { SkeletonBlock } from './SkeletonBlock'

export const ProfileScreenSkeleton: React.FC = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Загрузка формы…">
    <AppCard>
      <MemberIdentitySkeleton />
    </AppCard>
    <AppCard className="space-y-3">
      <SkeletonBlock className="h-4 w-40" />
      {Array.from({ length: 10 }, (_, index) => (
        <FormFieldSkeleton key={index} />
      ))}
      <SkeletonBlock className="h-11 w-full" />
      <SkeletonBlock className="h-10 w-28" />
    </AppCard>
    <AppCard className="space-y-3">
      <SkeletonBlock className="h-4 w-28" />
      <SkeletonBlock className="h-10 w-full rounded-2xl" />
    </AppCard>
  </div>
)
