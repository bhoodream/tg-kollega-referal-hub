import React, { useEffect } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { isNotFoundApiError } from '../lib/isNotFoundApiError'
import {
  readAboutMeFeedbackMeta,
  readFeedbackRequestTitle,
} from '../lib/feedbackMeta'
import { readRecordTimestamps } from '../lib/recordTimestamps'
import { statusBadgeClass } from '../lib/statusStyles'
import type { TrReferralFeedback } from '../lib/types'
import { UI_ERRORS } from '../lib/uiLabels'
import { useAppStackContext } from '../context/AppStackContext'
import { useFeedbackListQuery, useFeedbackDetailQuery } from '../hooks/useReferralFeedbackQuery'
import { useLocalSwipeList } from '../hooks/useLocalSwipeList'
import { toast } from './AppToaster'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppSectionPageControls } from './ui/AppSectionPageControls'
import { AppSwipeCarousel } from './ui/AppSwipeCarousel'
import { EmptyState, ErrorState } from './StatusPanels'
import { FeedbackDetailSkeleton } from './skeletons/FeedbackDetailSkeleton'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'
import { SectionListSkeleton } from './skeletons/SectionListSkeleton'
import { FeedbackListRow } from './FeedbackListRow'
import { AppIcon } from './icons/AppIcon'
import { AppMultilineText } from './ui/AppMultilineText'
import { AppCard } from './ui/AppCard'
import { StarRating } from './ui/StarRating'

type FeedbackListScreenProps = {
  list: 'authored' | 'about-me'
}

const RecommendBadge: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) {
    return null
  }

  return (
    <span className={`${statusBadgeClass('success')} gap-1`}>
      <AppIcon name="CheckCircle2" size="xs" />
      Рекомендую
    </span>
  )
}

export const FeedbackListScreen: React.FC<FeedbackListScreenProps> = ({ list }) => {
  const { pop, push } = useAppStackContext()
  const isAuthored = list === 'authored'
  const query = useFeedbackListQuery(list)

  useEffect(() => {
    if (query.isError) {
      toast.error(mapApiErrorMessage(query.error, UI_ERRORS.loadRequests))
    }
  }, [query.error, query.isError])

  const swipeList = useLocalSwipeList({
    items: query.data?.items ?? [],
    isLoading: query.isLoading,
  })

  const openItem = (item: TrReferralFeedback) => {
    if (isAuthored) {
      push({ id: 'feedback-compose', feedbackId: item.id })
      return
    }
    push({ id: 'feedback-detail', feedbackId: item.id })
  }

  return (
    <AppStackScreen
      title={isAuthored ? 'Мои отзывы' : 'Обо мне'}
      onBack={pop}
      action={
        <AppSectionPageControls
          page={swipeList.page}
          pageSize={swipeList.pageSize}
          total={swipeList.items.length}
          onPageChange={swipeList.setPage}
        />
      }
    >
      <AppSwipeCarousel
        items={swipeList.items}
        page={swipeList.page}
        pageSize={swipeList.pageSize}
        isLoading={swipeList.isLoading}
        onPageChange={swipeList.setPage}
        loadingContent={<SectionListSkeleton {...LIST_SKELETON_PROFILES.feedbackList} />}
        emptyContent={
          <EmptyState
            message={isAuthored ? 'Вы ещё не оставляли отзывов' : 'Пока нет отзывов о вас'}
            icon="MessageSquare"
          />
        }
        renderPage={(pageItems) =>
          pageItems.map((item) => (
            <FeedbackListRow
              key={item.id}
              feedback={item}
              subtitleMode={isAuthored ? 'authored' : 'about-me'}
              onPress={() => openItem(item)}
            />
          ))
        }
      />
    </AppStackScreen>
  )
}

type FeedbackDetailScreenProps = {
  feedbackId: string
}

export const FeedbackDetailScreen: React.FC<FeedbackDetailScreenProps> = ({ feedbackId }) => {
  const { pop } = useAppStackContext()
  const { data: item, isLoading, isError, error, refetch } = useFeedbackDetailQuery(feedbackId)

  useEffect(() => {
    if (isError && !isNotFoundApiError(error)) {
      toast.error(mapApiErrorMessage(error, UI_ERRORS.loadRequests))
    }
  }, [error, isError])

  if (isLoading && !item) {
    return (
      <AppStackScreen title="Отзыв" onBack={pop}>
        <FeedbackDetailSkeleton />
      </AppStackScreen>
    )
  }

  if (isError && isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Отзыв" onBack={pop}>
        <EmptyState message="Отзыв не найден" icon="MessageSquare" />
      </AppStackScreen>
    )
  }

  if (isError && !isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Отзыв" onBack={pop}>
        <ErrorState
          message={mapApiErrorMessage(error, UI_ERRORS.loadRequests)}
          onRetry={() => void refetch()}
        />
      </AppStackScreen>
    )
  }

  if (!item) {
    return (
      <AppStackScreen title="Отзыв" onBack={pop}>
        <EmptyState message="Отзыв не найден" icon="MessageSquare" />
      </AppStackScreen>
    )
  }

  return (
    <AppStackScreen title="Отзыв" onBack={pop}>
      <AppCard
        title={readFeedbackRequestTitle(item.request)}
        meta={readAboutMeFeedbackMeta(item)}
        timestamps={readRecordTimestamps(item)}
        badge={<RecommendBadge active={Boolean(item.would_recommend)} />}
      >
        <div className="space-y-2">
          <StarRating value={item.rating} readonly size="sm" />
          <AppMultilineText className="text-sm text-ink-muted">{item.text}</AppMultilineText>
        </div>
      </AppCard>
    </AppStackScreen>
  )
}
