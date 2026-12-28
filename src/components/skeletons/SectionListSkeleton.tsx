import React from 'react'
import { DEFAULT_PAGE_SIZE } from '../../lib/listPagination'
import { ListRowSkeleton, type ListRowTrailingVariant } from './ListRowSkeleton'

type SectionListSkeletonProps = {
  rows?: number
  trailing?: ListRowTrailingVariant
  badgeCount?: number
}

export const SectionListSkeleton: React.FC<SectionListSkeletonProps> = ({
  rows = DEFAULT_PAGE_SIZE,
  trailing = 'badge',
  badgeCount = 1,
}) => (
  <div className="app-swipe-pagination__page" aria-busy="true" aria-label="Загрузка…">
    {Array.from({ length: rows }, (_, rowIndex) => (
      <ListRowSkeleton
        key={rowIndex}
        index={rowIndex}
        trailing={trailing}
        badgeCount={badgeCount}
      />
    ))}
  </div>
)

export const HubMenuSkeleton: React.FC<SectionListSkeletonProps> = ({ rows = 3, trailing }) => (
  <SectionListSkeleton rows={rows} trailing={trailing} />
)
