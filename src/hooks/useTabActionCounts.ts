import { useMemo } from 'react'
import { useAppSession } from '../context/AppSessionContext'
import type { AppPerspective } from './useAppPerspective'
import { useFeedbackComposeQuery, useFeedbackListQuery } from './useReferralFeedbackQuery'
import { useProfileQuery } from './useProfileQuery'
import { useReferralRequestsListQuery } from './useReferralRequestsQuery'
import { resolveTabActionBadges } from '../lib/tabActionCounts'
import type { AppTab } from '../lib/constants'

export const useTabActionCounts = (
  perspective: AppPerspective,
  enabled = false,
): Partial<Record<AppTab, number>> => {
  const { session } = useAppSession()
  const profileQuery = useProfileQuery(enabled)
  const incomingQuery = useReferralRequestsListQuery('incoming', enabled)
  const outgoingQuery = useReferralRequestsListQuery('outgoing', enabled)
  const authoredQuery = useFeedbackListQuery('authored', enabled)
  const composeQuery = useFeedbackComposeQuery(undefined, enabled)

  return useMemo(
    () =>
      resolveTabActionBadges({
        perspective,
        memberRole: session?.member.role,
        profile: profileQuery.data,
        incomingItems: incomingQuery.data?.items ?? [],
        outgoingItems: outgoingQuery.data?.items ?? [],
        eligibleRequests: composeQuery.data?.eligible ?? [],
        authoredFeedback: authoredQuery.data?.items ?? [],
      }),
    [
      perspective,
      session?.member.role,
      profileQuery.data,
      incomingQuery.data?.items,
      outgoingQuery.data?.items,
      composeQuery.data?.eligible,
      authoredQuery.data?.items,
    ],
  )
}
