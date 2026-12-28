import type { DictionaryType } from './types'

export type OpportunityListParams = {
  mine?: boolean
  match?: boolean
  page: number
  pageSize: number
}

export type ReferralRequestListParams = {
  direction: 'incoming' | 'outgoing'
  page: number
  pageSize: number
}

export type FeedbackListParams = {
  list: 'authored' | 'about-me'
  page: number
  pageSize: number
}

export type MembersListParams = {
  page: number
  pageSize: number
}

export const queryKeys = {
  opportunities: {
    all: ['opportunities'] as const,
    list: (params: OpportunityListParams) => ['opportunities', 'list', params] as const,
    detail: (id: string, perspective: 'referrer' | 'candidate') =>
      ['opportunities', 'detail', id, perspective] as const,
  },
  requests: {
    all: ['referral-requests'] as const,
    list: (params: ReferralRequestListParams) => ['referral-requests', 'list', params] as const,
    detail: (direction: 'incoming' | 'outgoing', id: string) =>
      ['referral-requests', 'detail', direction, id] as const,
  },
  feedback: {
    all: ['referral-feedback'] as const,
    list: (params: FeedbackListParams) => ['referral-feedback', 'list', params] as const,
    detail: (id: string) => ['referral-feedback', 'detail', id] as const,
    eligible: ['referral-feedback', 'eligible'] as const,
    compose: (feedbackId?: string) => ['referral-feedback', 'compose', feedbackId ?? 'new'] as const,
  },
  profile: ['profile'] as const,
  hubStats: ['hub', 'stats'] as const,
  supportTotals: ['support', 'totals'] as const,
  members: {
    all: ['members'] as const,
    list: (params: MembersListParams) => ['members', 'list', params] as const,
    detail: (id: string) => ['members', 'detail', id] as const,
  },
  dictionaries: (type: DictionaryType, search: string) =>
    ['dictionaries', type, search] as const,
}
