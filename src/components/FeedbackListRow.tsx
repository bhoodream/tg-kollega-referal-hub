import React from 'react'
import {
  readAboutMeFeedbackMeta,
  readAuthoredFeedbackMeta,
  readFeedbackRequestTitle,
} from '../lib/feedbackMeta'
import type { TrReferralFeedback } from '../lib/types'
import { AppIcon } from './icons/AppIcon'
import { AppListRow } from './ui/AppListRow'
import { StarRating } from './ui/StarRating'

type FeedbackListRowProps = {
  feedback: TrReferralFeedback
  subtitleMode: 'authored' | 'about-me'
  onPress?: () => void
}

export const FeedbackLeadingIcon: React.FC = () => (
  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
    <AppIcon name="MessageSquare" size="sm" />
  </span>
)

export const FeedbackListRow: React.FC<FeedbackListRowProps> = ({
  feedback,
  subtitleMode,
  onPress,
}) => (
  <AppListRow
    title={readFeedbackRequestTitle(feedback.request)}
    subtitle={
      subtitleMode === 'authored'
        ? readAuthoredFeedbackMeta(feedback)
        : readAboutMeFeedbackMeta(feedback)
    }
    leading={<FeedbackLeadingIcon />}
    trailing={<StarRating value={feedback.rating} readonly size="sm" />}
    onPress={onPress}
  />
)
