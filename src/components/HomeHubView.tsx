import React, { useMemo } from 'react'
import { MEMBERS_PATH, OPPORTUNITIES_PATH } from '../lib/constants'
import { PAGE_GUTTER } from '../lib/appUiTokens'
import {
  countComposeEligibleFeedback,
  countProfileActionNeeded,
  requestsNeedingAction,
} from '../lib/tabActionCounts'
import { buildHomeHubSummary } from '../lib/homeHubSummary'
import { readIncomingRequestMeta, readOutgoingRequestMeta } from '../lib/requestCardMeta'
import type { AppPerspective } from '../hooks/useAppPerspective'
import type { TrReferralRequest } from '../lib/types'
import { useAppStackContext } from '../context/AppStackContext'
import { useAppSession } from '../context/AppSessionContext'
import { useProfileQuery } from '../hooks/useProfileQuery'
import { useReferralRequestsListQuery } from '../hooks/useReferralRequestsQuery'
import { useFeedbackComposeQuery, useFeedbackListQuery } from '../hooks/useReferralFeedbackQuery'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'
import { AppSection } from './ui/AppSection'
import { AppListRow } from './ui/AppListRow'
import { AppIcon } from './icons/AppIcon'
import { AppTabLink } from './ui/AppTabLink'
import { useHubConfig } from '../context/HubConfigContext'
import { HomeStatsGrid } from './HomeStatsGrid'
import { useHubStatsQuery } from '../hooks/useHubStatsQuery'
import { HomeStatusHero } from './HomeStatusHero'
import { HomeActionStrip } from './HomeActionStrip'
import { HomeFeedbackSection } from './HomeFeedbackSection'
import type { HubStatCategory } from '../lib/hubStatCategory'
import { HubMenuSkeleton } from './skeletons/SectionListSkeleton'

type HomeHubViewProps = {
  perspective: AppPerspective
}

const readRequestTitle = (request: TrReferralRequest): string =>
  typeof request.opportunity === 'object' ? request.opportunity.title : String(request.opportunity)

export const HomeHubView: React.FC<HomeHubViewProps> = ({ perspective }) => {
  const { push } = useAppStackContext()
  const { session } = useAppSession()
  const { readonly, support } = useHubConfig()
  const hubStatsQuery = useHubStatsQuery()
  const profileQuery = useProfileQuery()
  const incomingQuery = useReferralRequestsListQuery('incoming', true)
  const outgoingQuery = useReferralRequestsListQuery('outgoing', true)
  const authoredQuery = useFeedbackListQuery('authored')
  const composeQuery = useFeedbackComposeQuery()

  const isReferrerView = perspective === 'referrer'
  const canCreateOpportunity = isReferrerView && session?.member.role !== 'candidate' && !readonly
  const requestDirection = isReferrerView ? 'incoming' : 'outgoing'
  const requestsLoading =
    (incomingQuery.isLoading && !incomingQuery.data) ||
    (outgoingQuery.isLoading && !outgoingQuery.data)
  const profileLoading =
    !isReferrerView &&
    session?.member.role !== 'referrer' &&
    profileQuery.isLoading &&
    !profileQuery.data
  const feedbackLoading =
    (authoredQuery.isLoading && !authoredQuery.data) ||
    (composeQuery.isLoading && !composeQuery.data)
  const isSummaryLoading = requestsLoading || profileLoading || feedbackLoading
  const isStatsLoading = hubStatsQuery.isLoading && !hubStatsQuery.data

  const urgentRequests = useMemo(
    () =>
      requestsNeedingAction(
        incomingQuery.data?.items ?? [],
        outgoingQuery.data?.items ?? [],
        perspective,
      ),
    [incomingQuery.data?.items, outgoingQuery.data?.items, perspective],
  )

  const pendingFeedback = useMemo(
    () =>
      countComposeEligibleFeedback(
        composeQuery.data?.eligible ?? [],
        authoredQuery.data?.items ?? [],
      ),
    [authoredQuery.data?.items, composeQuery.data?.eligible],
  )

  const needsProfile =
    countProfileActionNeeded(perspective, session?.member.role, profileQuery.data) > 0

  const summary = useMemo(
    () =>
      buildHomeHubSummary({
        urgentRequests: urgentRequests.length,
        pendingFeedback,
        needsProfile,
      }),
    [needsProfile, pendingFeedback, urgentRequests.length],
  )

  const hasUrgentItems = urgentRequests.length > 0 || needsProfile

  const openRequest = (request: TrReferralRequest) => {
    push({ id: 'request', requestId: request.id, direction: requestDirection })
  }

  const openCompose = () => {
    push({ id: 'feedback-compose' })
  }

  const openProfile = () => {
    push({ id: 'profile' })
  }

  const openCreateOpportunity = () => {
    push({ id: 'opportunity-form' })
  }

  const openStatsCategory = (category: HubStatCategory) => {
    push({ id: 'hub-stats-detail', category })
  }

  const openDonations = () => {
    push({ id: 'support-donation' })
  }

  const homeActions = [
    {
      id: 'feedback',
      label: 'Отзыв',
      icon: 'MessageSquare' as const,
      onPress: openCompose,
      disabled: pendingFeedback === 0,
      actionMark: pendingFeedback > 0,
    },
    ...(canCreateOpportunity
      ? [
          {
            id: 'create-opportunity',
            label: 'Новый реф',
            icon: 'Plus' as const,
            onPress: openCreateOpportunity,
          },
        ]
      : []),
    {
      id: 'profile',
      label: 'Профиль',
      icon: 'User' as const,
      onPress: openProfile,
      actionMark: needsProfile,
    },
  ]

  return (
    <div className={`${PAGE_GUTTER} space-y-5 py-2`}>
      <HomeStatusHero
        summary={isSummaryLoading ? null : summary}
        isLoading={isSummaryLoading}
        footer={
          !isSummaryLoading && summary.total === 0 ? (
            <>
              Загляните в{' '}
              {isReferrerView ? (
                <AppTabLink path={MEMBERS_PATH}>Участники</AppTabLink>
              ) : (
                <AppTabLink path={OPPORTUNITIES_PATH}>Рефы</AppTabLink>
              )}
              .
            </>
          ) : undefined
        }
      />

      <HomeActionStrip actions={homeActions} />

      {hasUrgentItems || isSummaryLoading ? (
        <AppSection icon="Sparkles" title="Требует внимания">
          {isSummaryLoading ? (
            <HubMenuSkeleton {...LIST_SKELETON_PROFILES.homeHubMenu} />
          ) : (
            <div className="space-y-2">
              {urgentRequests.map((request) => (
                <AppListRow
                  key={request.id}
                  title={readRequestTitle(request)}
                  subtitle={
                    requestDirection === 'incoming'
                      ? readIncomingRequestMeta(request)
                      : readOutgoingRequestMeta(request)
                  }
                  leading={
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                      <AppIcon name={requestDirection === 'incoming' ? 'Inbox' : 'Send'} size="sm" />
                    </span>
                  }
                  actionMark
                  onPress={() => openRequest(request)}
                />
              ))}

              {needsProfile ? (
                <AppListRow
                  title="Заполнить профиль"
                  subtitle="Нужен для откликов на рефы"
                  leading={
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                      <AppIcon name="User" size="sm" />
                    </span>
                  }
                  actionMark
                  actionMarkLabel="Нужен профиль"
                  onPress={openProfile}
                />
              ) : null}
            </div>
          )}
        </AppSection>
      ) : null}

      <HomeFeedbackSection />

      <AppSection icon="Building2" title="Хаб в цифрах">
        <HomeStatsGrid
          stats={hubStatsQuery.data ?? null}
          isLoading={isStatsLoading}
          donationsEnabled={support.enabled}
          onCategoryPress={openStatsCategory}
          onDonationsPress={support.enabled ? openDonations : undefined}
        />
      </AppSection>
    </div>
  )
}
