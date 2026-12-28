import React from 'react'
import { SkeletonBlock } from './SkeletonBlock'

type AppSectionSkeletonProps = {
  children: React.ReactNode
}

export const AppSectionSkeleton: React.FC<AppSectionSkeletonProps> = ({ children }) => (
  <section className="space-y-2" aria-hidden>
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2">
        <SkeletonBlock className="h-5 w-5 shrink-0 rounded-full" />
        <SkeletonBlock className="h-5 w-36" />
      </h2>
    </div>
    {children}
  </section>
)
