import { apiFetch } from './apiClient'
import { MAX_LIST_FETCH, type PaginatedResult } from './listPagination'
import type { TrReferralFeedback, TrReferralRequest, TrProfile } from './types'

export type FeedbackListKind = 'authored' | 'about-me'

export const fetchFeedbackList = async (
  list: FeedbackListKind,
): Promise<PaginatedResult<TrReferralFeedback>> => {
  const query =
    list === 'authored'
      ? `authoredPage=1&pageSize=${MAX_LIST_FETCH}`
      : `aboutMePage=1&pageSize=${MAX_LIST_FETCH}`
  const data = await apiFetch<{
    authored: PaginatedResult<TrReferralFeedback>
    aboutMe: PaginatedResult<TrReferralFeedback>
  }>(`/api/referral-feedback?${query}`)
  return list === 'authored' ? data.authored : data.aboutMe
}

export const fetchFeedbackById = async (id: string): Promise<TrReferralFeedback | null> => {
  const data = await apiFetch<{ item: TrReferralFeedback }>(
    `/api/referral-feedback?id=${encodeURIComponent(id)}`,
  )
  return data.item ?? null
}

export const fetchEligibleFeedbackRequests = async (): Promise<TrReferralRequest[]> => {
  const data = await apiFetch<{ eligible: TrReferralRequest[] }>(
    '/api/referral-feedback?eligible=true',
  )
  return data.eligible
}

export type FeedbackMutationBody = {
  requestId: string
  rating: number
  text: string
  wouldRecommend: boolean
}

export type FeedbackUpdateBody = {
  rating: number
  text: string
  wouldRecommend: boolean
}

export const createFeedbackRequest = async (body: FeedbackMutationBody) => {
  await apiFetch('/api/referral-feedback', {
    method: 'POST',
    body,
  })
}

export const updateFeedbackRequest = async (id: string, body: FeedbackUpdateBody) => {
  await apiFetch(`/api/referral-feedback?id=${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body,
  })
}

export const fetchProfile = async (): Promise<TrProfile | null> => {
  const data = await apiFetch<{ profile: TrProfile | null }>('/api/profile')
  return data.profile
}

export type ProfileMutationBody = {
  headline: string
  roleId: string | null
  gradeId: string | null
  locationId: string | null
  workFormatId: string | null
  skillIds: string[]
  experienceYears: number | null
  cvUrl: string | null
  profileUrl: string | null
  searchStatus: TrProfile['search_status']
  isAnonymous: boolean
}

export const saveProfileRequest = async (body: ProfileMutationBody): Promise<TrProfile> => {
  const data = await apiFetch<{ profile: TrProfile }>('/api/profile', {
    method: 'POST',
    body,
  })
  return data.profile
}
