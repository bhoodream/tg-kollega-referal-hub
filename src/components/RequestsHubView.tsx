import React, { useEffect, useMemo } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import type { TrReferralRequest } from '../lib/types'
import { PAGE_GUTTER } from '../lib/appUiTokens'
import { readIncomingRequestMeta, readOutgoingRequestMeta } from '../lib/requestCardMeta'
import { UI_ERRORS } from '../lib/uiLabels'
import { useAppStackContext } from '../context/AppStackContext'
import { useAppSession } from '../context/AppSessionContext'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { useReferralRequestsListQuery } from '../hooks/useReferralRequestsQuery'
import { useLocalSwipeList } from '../hooks/useLocalSwipeList'
import { toast } from './AppToaster'
import { AppSection } from './ui/AppSection'
import { AppListRow } from './ui/AppListRow'
import { AppSectionPageControls } from './ui/AppSectionPageControls'
import { AppSwipeCarousel } from './ui/AppSwipeCarousel'
import { EmptyState } from './StatusPanels'
import { AppPolicyHint } from './ui/AppPolicyHint'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'
import { isRequestActionNeeded, sortRequestsByActionNeeded } from '../lib/tabActionCounts'
import { SectionListSkeleton } from './skeletons/SectionListSkeleton'
import { MemberAvatar } from './MemberAvatar'
import { AppIcon } from './icons/AppIcon'
import { StatusBadge } from './ui/StatusBadge'

type RequestsHubViewProps = {
  perspective: AppPerspective
}

export const RequestsHubView: React.FC<RequestsHubViewProps> = ({ perspective }) => {
  const { push } = useAppStackContext()
  const { session } = useAppSession()
  const isReferrerView = perspective === 'referrer'
  const isCandidateOnly = session?.member.role === 'candidate'

  const incomingQuery = useReferralRequestsListQuery('incoming', isReferrerView)
  const outgoingQuery = useReferralRequestsListQuery('outgoing', !isReferrerView)

  useEffect(() => {
    if (incomingQuery.isError) {
      toast.error(mapApiErrorMessage(incomingQuery.error, UI_ERRORS.loadRequests))
    }
  }, [incomingQuery.error, incomingQuery.isError])

  useEffect(() => {
    if (outgoingQuery.isError) {
      toast.error(mapApiErrorMessage(outgoingQuery.error, UI_ERRORS.loadRequests))
    }
  }, [outgoingQuery.error, outgoingQuery.isError])

  const sortedIncoming = useMemo(
    () => sortRequestsByActionNeeded(incomingQuery.data?.items ?? [], perspective),
    [incomingQuery.data?.items, perspective],
  )
  const sortedOutgoing = useMemo(
    () => sortRequestsByActionNeeded(outgoingQuery.data?.items ?? [], perspective),
    [outgoingQuery.data?.items, perspective],
  )

  const incomingList = useLocalSwipeList({
    items: sortedIncoming,
    isLoading: incomingQuery.isLoading,
    enabled: isReferrerView,
  })
  const outgoingList = useLocalSwipeList({
    items: sortedOutgoing,
    isLoading: outgoingQuery.isLoading,
    enabled: !isReferrerView,
  })

  const openRequest = (request: TrReferralRequest, direction: 'incoming' | 'outgoing') => {
    push({ id: 'request', requestId: request.id, direction })
  }

  const renderRequestRow = (request: TrReferralRequest, direction: 'incoming' | 'outgoing') => {
    const title =
      typeof request.opportunity === 'object' ? request.opportunity.title : String(request.opportunity)
    const meta =
      direction === 'incoming'
        ? readIncomingRequestMeta(request)
        : readOutgoingRequestMeta(request)

    const needsAction = isRequestActionNeeded(request, perspective)
    const candidate = typeof request.candidate === 'object' ? request.candidate : null
    const profile = typeof request.profile === 'object' ? request.profile : null
    const showCandidateAvatar =
      direction === 'incoming' && candidate && !profile?.is_anonymous && candidate.photo_url

    return (
      <AppListRow
        key={request.id}
        title={title}
        subtitle={meta}
        leading={
          showCandidateAvatar ? (
            <MemberAvatar photoUrl={candidate.photo_url} className="h-9 w-9" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
              <AppIcon name={direction === 'incoming' ? 'Inbox' : 'Send'} size="sm" />
            </span>
          )
        }
        trailing={<StatusBadge kind="request" status={request.status} variant="icon" />}
        actionMark={needsAction}
        onPress={() => openRequest(request, direction)}
      />
    )
  }

  const list = isReferrerView ? incomingList : outgoingList
  const direction = isReferrerView ? 'incoming' : 'outgoing'

  return (
    <div className={`${PAGE_GUTTER} space-y-5 py-2`}>
      <AppSection
        icon={isReferrerView ? 'Inbox' : 'Send'}
        title={isReferrerView ? 'Входящие' : 'Мои заявки'}
        action={
          <AppSectionPageControls
            page={list.page}
            pageSize={list.pageSize}
            total={list.items.length}
            onPageChange={list.setPage}
          />
        }
      >
        <AppSwipeCarousel
          items={list.items}
          page={list.page}
          pageSize={list.pageSize}
          isLoading={list.isLoading}
          onPageChange={list.setPage}
          loadingContent={<SectionListSkeleton {...LIST_SKELETON_PROFILES.requests} />}
          emptyContent={
            isReferrerView && isCandidateOnly ? (
              <AppPolicyHint>
                Входящие заявки доступны участникам с ролью реферера.
              </AppPolicyHint>
            ) : (
              <EmptyState
                message={isReferrerView ? 'Входящих заявок пока нет' : 'Вы ещё не отправляли заявки'}
                icon={isReferrerView ? 'Inbox' : 'Send'}
              />
            )
          }
          renderPage={(pageItems) =>
            pageItems.map((request) => renderRequestRow(request, direction))
          }
        />
      </AppSection>
    </div>
  )
}
