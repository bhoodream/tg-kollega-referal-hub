import React from 'react'
import { useAppStackContext } from '../context/AppStackContext'
import { useFeedbackListQuery } from '../hooks/useReferralFeedbackQuery'
import { AppSection } from './ui/AppSection'
import { AppListRow } from './ui/AppListRow'
import { AppIcon } from './icons/AppIcon'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'
import { HubMenuSkeleton } from './skeletons/SectionListSkeleton'

export const HomeFeedbackSection: React.FC = () => {
  const { push } = useAppStackContext()
  const authoredQuery = useFeedbackListQuery('authored')
  const aboutMeQuery = useFeedbackListQuery('about-me')

  const isLoading =
    (authoredQuery.isLoading && !authoredQuery.data) ||
    (aboutMeQuery.isLoading && !aboutMeQuery.data)

  const openAuthoredList = () => {
    push({ id: 'feedback-list', list: 'authored' })
  }

  const openAboutMeList = () => {
    push({ id: 'feedback-list', list: 'about-me' })
  }

  return (
    <AppSection icon="MessageSquare" title="Отзывы">
      {isLoading ? (
        <HubMenuSkeleton {...LIST_SKELETON_PROFILES.feedbackHubMenu} />
      ) : (
        <div className="space-y-2">
          <AppListRow
            title="Мои отзывы"
            subtitle={`${authoredQuery.data?.total ?? 0} всего`}
            leading={
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                <AppIcon name="MessageSquare" size="sm" />
              </span>
            }
            onPress={openAuthoredList}
          />
          <AppListRow
            title="Обо мне"
            subtitle={`${aboutMeQuery.data?.total ?? 0} всего`}
            leading={
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                <AppIcon name="User" size="sm" />
              </span>
            }
            onPress={openAboutMeList}
          />
        </div>
      )}
    </AppSection>
  )
}
