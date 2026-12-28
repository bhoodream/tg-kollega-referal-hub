import React from 'react'
import { FormFieldSkeleton } from './FormFieldSkeleton'
import { SkeletonBlock } from './SkeletonBlock'
import { TextareaFieldSkeleton } from './TextareaFieldSkeleton'

export const OpportunityFormSkeleton: React.FC = () => (
  <div className="space-y-3" aria-busy="true" aria-label="Загрузка формы…">
    <SkeletonBlock className="h-12 w-full rounded-2xl" />
    {Array.from({ length: 9 }, (_, index) => (
      <FormFieldSkeleton key={index} />
    ))}
    <TextareaFieldSkeleton />
    <div className="flex flex-wrap gap-2" aria-hidden>
      <SkeletonBlock className="h-10 w-28" />
      <SkeletonBlock className="h-10 w-24" />
    </div>
  </div>
)
