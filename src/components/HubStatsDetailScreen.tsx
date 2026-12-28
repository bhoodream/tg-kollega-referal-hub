import React from 'react'
import type { HubStatCategory } from '../lib/hubStatCategory'
import { HUB_STAT_CATEGORY_LABELS } from '../lib/hubStatCategory'
import type { HubStatsBreakdown } from '../lib/hubParticipantStats'
import { useHubStatsQuery } from '../hooks/useHubStatsQuery'
import { useAppStackContext } from '../context/AppStackContext'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppListRow } from './ui/AppListRow'
import { EmptyState } from './StatusPanels'
import { SectionListSkeleton } from './skeletons/SectionListSkeleton'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'

type HubStatsDetailScreenProps = {
  category: HubStatCategory
}

const readBreakdownItems = (
  breakdown: HubStatsBreakdown | undefined,
  category: HubStatCategory,
) => breakdown?.[category] ?? []

export const HubStatsDetailScreen: React.FC<HubStatsDetailScreenProps> = ({ category }) => {
  const { pop } = useAppStackContext()
  const statsQuery = useHubStatsQuery()
  const items = readBreakdownItems(statsQuery.data?.breakdown, category)

  return (
    <AppStackScreen title={HUB_STAT_CATEGORY_LABELS[category]} onBack={pop}>
      {statsQuery.isLoading && !statsQuery.data ? (
        <SectionListSkeleton {...LIST_SKELETON_PROFILES.homeHubMenu} />
      ) : items.length === 0 ? (
        <EmptyState message="Пока нет данных для этой категории." />
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <AppListRow
              key={item.id}
              title={item.label}
              subtitle={item.hint}
            />
          ))}
        </div>
      )}
    </AppStackScreen>
  )
}
