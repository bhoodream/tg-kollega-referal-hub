import { useQuery } from '@tanstack/react-query'
import {
  fetchEligibleFeedbackRequests,
  fetchFeedbackById,
  fetchFeedbackList,
} from '../lib/fetchProfileAndFeedback'
import { MAX_LIST_FETCH } from '../lib/listPagination'
import { queryKeys } from '../lib/queryKeys'
import type { FeedbackListKind } from '../lib/fetchProfileAndFeedback'

export const useFeedbackListQuery = (list: FeedbackListKind, enabled = true) =>
  useQuery({
    queryKey: queryKeys.feedback.list({ list, page: 1, pageSize: MAX_LIST_FETCH }),
    queryFn: () => fetchFeedbackList(list),
    enabled,
  })

export const useFeedbackDetailQuery = (feedbackId: string) =>
  useQuery({
    queryKey: queryKeys.feedback.detail(feedbackId),
    queryFn: () => fetchFeedbackById(feedbackId),
    enabled: Boolean(feedbackId),
  })

export const useFeedbackComposeQuery = (feedbackId?: string, enabled = true) =>
  useQuery({
    queryKey: queryKeys.feedback.compose(feedbackId),
    queryFn: async () => {
      const [eligible, authored] = await Promise.all([
        fetchEligibleFeedbackRequests(),
        fetchFeedbackList('authored'),
      ])
      const editingItem = feedbackId
        ? authored.items.find((entry) => entry.id === feedbackId) ?? null
        : null
      return { eligible, authored: authored.items, editingItem }
    },
    enabled,
  })
