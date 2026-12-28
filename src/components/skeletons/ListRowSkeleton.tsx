import React from 'react'
import { APP_LIST_ROW_CLASS } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'
import { SkeletonBlock } from './SkeletonBlock'

const LIST_ROW_SKELETON_WIDTHS = [
  { title: 'max-w-[75%]', subtitle: 'max-w-[50%]' },
  { title: 'max-w-[58%]', subtitle: 'max-w-[40%]' },
  { title: 'max-w-[68%]', subtitle: 'max-w-[46%]' },
  { title: 'max-w-[52%]', subtitle: 'max-w-[36%]' },
  { title: 'max-w-[62%]', subtitle: 'max-w-[44%]' },
] as const

export type ListRowTrailingVariant = 'badge' | 'stars' | 'none'

type ListRowSkeletonProps = {
  index?: number
  trailing?: ListRowTrailingVariant
  badgeCount?: number
}

const ListRowTrailingSkeleton: React.FC<{
  variant: ListRowTrailingVariant
  badgeCount: number
}> = ({ variant, badgeCount }) => {
  if (variant === 'none') {
    return null
  }

  if (variant === 'stars') {
    return (
      <div className="flex shrink-0 gap-0.5" aria-hidden>
        {Array.from({ length: 5 }, (_, starIndex) => (
          <SkeletonBlock key={starIndex} className="h-3.5 w-3.5 rounded-full" />
        ))}
      </div>
    )
  }

  if (badgeCount <= 1) {
    return <SkeletonBlock className="h-6 w-6 shrink-0 rounded-full" />
  }

  return (
    <div className="flex shrink-0 items-center gap-1" aria-hidden>
      {Array.from({ length: badgeCount }, (_, badgeIndex) => (
        <SkeletonBlock key={badgeIndex} className="h-6 w-6 shrink-0 rounded-full" />
      ))}
    </div>
  )
}

export const ListRowSkeleton: React.FC<ListRowSkeletonProps> = ({
  index = 0,
  trailing = 'badge',
  badgeCount = 1,
}) => {
  const widths = LIST_ROW_SKELETON_WIDTHS[index % LIST_ROW_SKELETON_WIDTHS.length]

  return (
    <div className={`${APP_LIST_ROW_CLASS} pointer-events-none`} aria-hidden>
      <SkeletonBlock className="h-9 w-9 shrink-0 rounded-full" />
      <span className="min-w-0 flex-1">
        <SkeletonBlock className={`block h-4 w-full ${widths.title}`} />
        <SkeletonBlock className={`mt-0.5 block h-3 w-full ${widths.subtitle}`} />
      </span>
      <ListRowTrailingSkeleton variant={trailing} badgeCount={badgeCount} />
      <AppIcon name="ChevronRight" size="sm" className="shrink-0 text-ink-muted/25" />
    </div>
  )
}
