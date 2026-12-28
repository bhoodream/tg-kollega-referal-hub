import type { HubStatCategory } from './hubStatCategory'

export type AppStackEntry =
  | { id: 'profile' }
  | { id: 'opportunity'; opportunityId: string }
  | { id: 'opportunity-form'; opportunityId?: string }
  | { id: 'request'; requestId: string; direction: 'incoming' | 'outgoing' }
  | { id: 'feedback-compose'; feedbackId?: string }
  | { id: 'feedback-detail'; feedbackId: string }
  | { id: 'feedback-list'; list: 'authored' | 'about-me' }
  | { id: 'member'; memberId: string }
  | { id: 'support-donation' }
  | { id: 'hub-stats-detail'; category: HubStatCategory }

export const stackEntryKey = (entry: AppStackEntry): string => {
  switch (entry.id) {
    case 'profile':
      return 'profile'
    case 'opportunity':
      return `opportunity:${entry.opportunityId}`
    case 'opportunity-form':
      return entry.opportunityId ? `opportunity-form:${entry.opportunityId}` : 'opportunity-form:new'
    case 'request':
      return `request:${entry.direction}:${entry.requestId}`
    case 'feedback-compose':
      return entry.feedbackId ? `feedback-compose:${entry.feedbackId}` : 'feedback-compose:new'
    case 'feedback-detail':
      return `feedback-detail:${entry.feedbackId}`
    case 'feedback-list':
      return `feedback-list:${entry.list}`
    case 'member':
      return `member:${entry.memberId}`
    case 'support-donation':
      return 'support-donation'
    case 'hub-stats-detail':
      return `hub-stats-detail:${entry.category}`
  }
}
