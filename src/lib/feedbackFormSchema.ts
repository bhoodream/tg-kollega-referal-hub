import type { TrReferralFeedback } from './types'
import { resolveRelationId } from './relationId'

export type FeedbackFormValues = {
  requestId: string
  rating: number
  text: string
  wouldRecommend: boolean
}

export const emptyFeedbackFormValues = (): FeedbackFormValues => ({
  requestId: '',
  rating: 5,
  text: '',
  wouldRecommend: true,
})

export const feedbackToFormValues = (feedback: TrReferralFeedback): FeedbackFormValues => ({
  requestId: resolveRelationId(feedback.request) ?? '',
  rating: feedback.rating,
  text: feedback.text,
  wouldRecommend: Boolean(feedback.would_recommend),
})
