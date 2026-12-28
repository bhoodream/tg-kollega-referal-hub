import React, { useEffect } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { PAGE_GUTTER } from '../lib/appUiTokens'
import { hasMatchingProfileData } from '../lib/matchingProfile'
import { type OpportunityCard } from '../lib/opportunityCardModel'
import { UI_ERRORS } from '../lib/uiLabels'
import { useAppSession } from '../context/AppSessionContext'
import { useAppStackContext } from '../context/AppStackContext'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { useOpportunitiesListQuery } from '../hooks/useOpportunitiesListQuery'
import { useLocalSwipeList } from '../hooks/useLocalSwipeList'
import { toast } from './AppToaster'
import { AppSection } from './ui/AppSection'
import { AppSectionPageControls } from './ui/AppSectionPageControls'
import { AppSwipeCarousel } from './ui/AppSwipeCarousel'
import { EmptyState } from './StatusPanels'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'
import { SectionListSkeleton } from './skeletons/SectionListSkeleton'
import { OpportunityCatalogRowTrailing } from './OpportunityCatalogRowTrailing'
import { OpportunityListRow } from './OpportunityListRow'
import { StatusBadge } from './ui/StatusBadge'

type OpportunitiesHubViewProps = {
  perspective: AppPerspective
}

export const OpportunitiesHubView: React.FC<OpportunitiesHubViewProps> = ({ perspective }) => {
  const { session } = useAppSession()
  const { push } = useAppStackContext()
  const isReferrerView = perspective === 'referrer'
  const hasMatchingData = hasMatchingProfileData(session?.profile)
  const canCreateOpportunity = session?.member.role !== 'candidate'

  const catalogQuery = useOpportunitiesListQuery('match', !isReferrerView)
  const mineQuery = useOpportunitiesListQuery('mine', isReferrerView)

  useEffect(() => {
    if (catalogQuery.isError) {
      toast.error(mapApiErrorMessage(catalogQuery.error, UI_ERRORS.loadOpportunities))
    }
  }, [catalogQuery.error, catalogQuery.isError])

  useEffect(() => {
    if (mineQuery.isError) {
      toast.error(mapApiErrorMessage(mineQuery.error, UI_ERRORS.loadOpportunities))
    }
  }, [mineQuery.error, mineQuery.isError])

  const catalog = useLocalSwipeList({
    items: catalogQuery.data?.items ?? [],
    isLoading: catalogQuery.isLoading,
    enabled: !isReferrerView,
  })
  const mineList = useLocalSwipeList({
    items: mineQuery.data?.items ?? [],
    isLoading: mineQuery.isLoading,
    enabled: isReferrerView,
  })

  const openOpportunity = (item: OpportunityCard) => {
    push({ id: 'opportunity', opportunityId: item.id })
  }

  const openCreateForm = () => {
    push({ id: 'opportunity-form' })
  }

  const renderCatalogRow = (item: OpportunityCard) => (
    <OpportunityListRow
      key={item.id}
      opportunity={item}
      trailing={<OpportunityCatalogRowTrailing item={item} hasMatchingData={hasMatchingData} />}
      onPress={() => openOpportunity(item)}
    />
  )

  const renderMineRow = (item: OpportunityCard) => (
    <OpportunityListRow
      key={item.id}
      opportunity={item}
      trailing={<StatusBadge kind="opportunity" status={item.status} variant="icon" />}
      onPress={() => openOpportunity(item)}
    />
  )

  return (
    <div className={`${PAGE_GUTTER} space-y-5 py-2`}>
      {isReferrerView ? (
        <AppSection
          icon="UserCheck"
          title="Мои рефы"
          titleAction={
            canCreateOpportunity ? (
              <button
                type="button"
                className="text-xs font-semibold text-accent"
                onClick={openCreateForm}
              >
                + Создать
              </button>
            ) : undefined
          }
          action={
            <AppSectionPageControls
              page={mineList.page}
              pageSize={mineList.pageSize}
              total={mineList.items.length}
              onPageChange={mineList.setPage}
            />
          }
        >
          <AppSwipeCarousel
            items={mineList.items}
            page={mineList.page}
            pageSize={mineList.pageSize}
            isLoading={mineList.isLoading}
            onPageChange={mineList.setPage}
            loadingContent={<SectionListSkeleton {...LIST_SKELETON_PROFILES.opportunities} />}
            emptyContent={
              <EmptyState message="Пока нет опубликованных рефов" icon="Briefcase" />
            }
            renderPage={(pageItems) => pageItems.map(renderMineRow)}
          />
        </AppSection>
      ) : (
        <AppSection
          icon="Sparkles"
          title="Все рефы"
          action={
            <AppSectionPageControls
              page={catalog.page}
              pageSize={catalog.pageSize}
              total={catalog.items.length}
              onPageChange={catalog.setPage}
            />
          }
        >
          <AppSwipeCarousel
            items={catalog.items}
            page={catalog.page}
            pageSize={catalog.pageSize}
            isLoading={catalog.isLoading}
            onPageChange={catalog.setPage}
            loadingContent={<SectionListSkeleton {...LIST_SKELETON_PROFILES.opportunities} />}
            emptyContent={<EmptyState message="Рефов пока нет" icon="Briefcase" />}
            renderPage={(pageItems) => pageItems.map(renderCatalogRow)}
          />
        </AppSection>
      )}
    </div>
  )
}
