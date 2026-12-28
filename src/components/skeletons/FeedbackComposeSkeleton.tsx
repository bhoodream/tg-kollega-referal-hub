import React from 'react'
import { CheckboxFieldSkeleton } from './CheckboxFieldSkeleton'
import { FormFieldSkeleton } from './FormFieldSkeleton'
import { SkeletonBlock } from './SkeletonBlock'
import { StarRatingSkeleton } from './StarRatingSkeleton'
import { TextareaFieldSkeleton } from './TextareaFieldSkeleton'

export const FeedbackComposeSkeleton: React.FC = () => (
  <div className="space-y-3" aria-busy="true" aria-label="Загрузка формы…">
    <SkeletonBlock className="h-12 w-full rounded-2xl" />
    <FormFieldSkeleton />
    <StarRatingSkeleton />
    <TextareaFieldSkeleton />
    <CheckboxFieldSkeleton />
    <SkeletonBlock className="h-10 w-32" />
  </div>
)
