import type { ComponentPropsWithoutRef } from 'react'

type SkeletonBlockProps = {
  readonly className?: string
} & Omit<ComponentPropsWithoutRef<'div'>, 'className' | 'children'>

export const SKELETON_CLASS = 'animate-pulse rounded-xl bg-skeleton'

export function SkeletonBlock({ className = '', ...props }: SkeletonBlockProps) {
  return <div {...props} className={`${SKELETON_CLASS} ${className}`.trim()} aria-hidden="true" data-skeleton="" />
}
