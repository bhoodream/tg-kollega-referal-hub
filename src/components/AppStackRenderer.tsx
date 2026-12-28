import React from 'react'
import type { AppStackEntry } from '../lib/appStackTypes'
import { useAppStackContext } from '../context/AppStackContext'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { ProfileScreen } from './ProfileScreen'
import { OpportunityDetailScreen } from './OpportunityDetailScreen'
import { OpportunityFormScreen } from './OpportunityFormScreen'
import { RequestDetailScreen } from './RequestDetailScreen'
import { FeedbackComposeScreen } from './FeedbackComposeScreen'
import { FeedbackDetailScreen, FeedbackListScreen } from './FeedbackListScreen'
import { MemberDetailScreen } from './MemberDetailScreen'
import { SupportDonationScreen } from './SupportDonationScreen'
import { HubStatsDetailScreen } from './HubStatsDetailScreen'

type AppStackRendererProps = {
  entry: AppStackEntry
  perspective: AppPerspective
}

export const AppStackRenderer: React.FC<AppStackRendererProps> = ({ entry, perspective }) => {
  switch (entry.id) {
    case 'profile':
      return <ProfileScreen />
    case 'opportunity':
      return (
        <OpportunityDetailScreen
          opportunityId={entry.opportunityId}
          perspective={perspective}
        />
      )
    case 'opportunity-form':
      return <OpportunityFormScreen opportunityId={entry.opportunityId} />
    case 'request':
      return (
        <RequestDetailScreen requestId={entry.requestId} direction={entry.direction} />
      )
    case 'feedback-compose':
      return <FeedbackComposeScreen feedbackId={entry.feedbackId} />
    case 'feedback-detail':
      return <FeedbackDetailScreen feedbackId={entry.feedbackId} />
    case 'feedback-list':
      return <FeedbackListScreen list={entry.list} />
    case 'member':
      return <MemberDetailScreen memberId={entry.memberId} />
    case 'support-donation':
      return <SupportDonationScreen />
    case 'hub-stats-detail':
      return <HubStatsDetailScreen category={entry.category} />
  }
}

export const AppStackLayer: React.FC<{
  perspective: AppPerspective
}> = ({ perspective }) => {
  const { top, isEmpty } = useAppStackContext()

  if (isEmpty || !top) {
    return null
  }

  return (
    <div className="absolute inset-0 z-40 flex min-h-0 flex-col bg-bg">
      <AppStackRenderer entry={top} perspective={perspective} />
    </div>
  )
}
