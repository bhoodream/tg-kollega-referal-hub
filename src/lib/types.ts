export type MemberRole = 'referrer' | 'candidate' | 'both'

export type DictionaryType =
  | 'companies'
  | 'skills'
  | 'grades'
  | 'roles'
  | 'locations'
  | 'workFormats'

export type OpportunityStatus = 'draft' | 'published' | 'archived'

export type SearchStatus = 'active' | 'passive' | 'hired' | 'hiring'

export type { RelationId, RelationRef } from './relationId'

import type { OpportunityCard } from './opportunityCardModel'
import type { RelationId, RelationRef } from './relationId'

export type ReferralRequestStatus =
  | 'new'
  | 'seen'
  | 'referred'
  | 'rejected'
  | 'completed'
  | 'withdrawn'

export type FeedbackSide = 'referrer' | 'candidate'

export type DictionaryItem = {
  id: RelationId
  name: string
  slug?: string | null
  status?: string | null
  sort?: number | null
}

export type WithPublicId = {
  public_id: RelationId
}

export type TrMember = {
  id: RelationId
  public_id?: RelationId
  telegram_id: number
  telegram_username?: string | null
  display_name: string
  role: MemberRole
  role_changed_at?: string | null
  is_active?: boolean | null
  photo_url?: string | null
  date_created?: string | null
}

export type TrOpportunity = {
  id: RelationId
  public_id?: RelationId
  referrer: RelationRef<TrMember>
  company: RelationRef<DictionaryItem>
  role?: RelationRef<DictionaryItem> | null
  grade?: RelationRef<DictionaryItem> | null
  title: string
  skills?: (RelationRef<DictionaryItem> | { tr_skills_id: RelationRef<DictionaryItem> | null })[] | null
  location?: RelationRef<DictionaryItem> | null
  work_format?: RelationRef<DictionaryItem> | null
  referral_bonus?: string | null
  interview_notes?: string | null
  vacancy_url?: string | null
  status: OpportunityStatus
  date_created?: string | null
  date_updated?: string | null
}

export type TrProfile = {
  id: RelationId
  public_id?: RelationId
  member: RelationRef<TrMember>
  headline: string
  company?: RelationRef<DictionaryItem> | null
  role?: RelationRef<DictionaryItem> | null
  grade?: RelationRef<DictionaryItem> | null
  location?: RelationRef<DictionaryItem> | null
  work_format?: RelationRef<DictionaryItem> | null
  skills?: (RelationRef<DictionaryItem> | { tr_skills_id: RelationRef<DictionaryItem> | null })[] | null
  experience_years?: number | null
  cv_url?: string | null
  profile_url?: string | null
  is_anonymous?: boolean | null
  search_status?: SearchStatus | null
  date_created?: string | null
  date_updated?: string | null
}

export type TrReferralRequest = {
  id: RelationId
  public_id?: RelationId
  opportunity: RelationRef<TrOpportunity>
  candidate: RelationRef<TrMember>
  profile: RelationRef<TrProfile>
  message?: string | null
  status: ReferralRequestStatus
  completed_at?: string | null
  date_created?: string | null
  date_updated?: string | null
}

export type TrReferralFeedback = {
  id: RelationId
  public_id?: RelationId
  request: RelationRef<TrReferralRequest>
  author: RelationRef<TrMember>
  author_side: FeedbackSide
  rating: number
  text: string
  would_recommend: boolean
  date_created?: string | null
  date_updated?: string | null
}

export type TrSchema = {
  tr_grades: DictionaryItem[]
  tr_roles: DictionaryItem[]
  tr_locations: DictionaryItem[]
  tr_work_formats: DictionaryItem[]
  tr_companies: DictionaryItem[]
  tr_skills: DictionaryItem[]
  tr_members: TrMember[]
  tr_opportunities: TrOpportunity[]
  tr_profiles: TrProfile[]
  tr_referral_requests: TrReferralRequest[]
  tr_referral_feedback: TrReferralFeedback[]
}

export type ClientMember = Omit<TrMember, 'public_id'>
export type ClientProfile = Omit<TrProfile, 'public_id'>
export type ClientOpportunity = Omit<TrOpportunity, 'public_id'>
export type ClientReferralRequest = Omit<TrReferralRequest, 'public_id'>
export type ClientReferralFeedback = Omit<TrReferralFeedback, 'public_id'>

export type MemberDirectoryEntry = {
  member: ClientMember
  profile: ClientProfile | null
  photoUrl: string | null
  hasCvFile: boolean
  feedbackCount: number
  publishedOpportunityCount: number
  hasDonations: boolean
}

export type MemberDetailEntry = MemberDirectoryEntry & {
  opportunities: OpportunityCard[]
  feedback: ClientReferralFeedback[]
  donationMonthRubTotal?: number
  donationMonthStarsTotal?: number
  donationPeriodLabel?: string
}

export type SessionMember = TrMember

export type SessionResponse = {
  member: ClientMember
  profile: ClientProfile | null
  photoUrl?: string | null
}
