export type ContentLimits = {
  title: number
  referralBonus: number
  interviewNotes: number
  url: number
  requestMessage: number
  feedbackText: number
  headline: number
  dictionaryName: number
  skillsCount: number
  experienceYearsMax: number
}

export type QuotaLimits = {
  maxPublishedOpportunities: number
  maxOpportunitiesPerDay: number
  maxReferralRequestsPerDay: number
  maxActiveReferralRequests: number
  maxDictionaryCreatesPerDay: number
  maxRoleChangesPerDay: number
  opportunityDedupDays: number
}

export type RateLimitConfig = {
  read: number
  mutation: number
  dictionary: number
}

export type HubFeatures = {
  feedback: boolean
  dictionaryCreate: boolean
  anonymousProfiles: boolean
  announcements: boolean
}

export type HubPolicies = {
  content: ContentLimits
  quotas: QuotaLimits
  rateLimits: RateLimitConfig
  membershipCacheTtlSec: number
}

export const DEFAULT_CONTENT_LIMITS: ContentLimits = {
  title: 120,
  referralBonus: 200,
  interviewNotes: 5000,
  url: 2048,
  requestMessage: 500,
  feedbackText: 2000,
  headline: 200,
  dictionaryName: 100,
  skillsCount: 15,
  experienceYearsMax: 50,
}

export const DEFAULT_QUOTA_LIMITS: QuotaLimits = {
  maxPublishedOpportunities: 10,
  maxOpportunitiesPerDay: 3,
  maxReferralRequestsPerDay: 5,
  maxActiveReferralRequests: 15,
  maxDictionaryCreatesPerDay: 10,
  maxRoleChangesPerDay: 1,
  opportunityDedupDays: 7,
}

export const DEFAULT_RATE_LIMITS: RateLimitConfig = {
  read: 120,
  mutation: 30,
  dictionary: 10,
}

export class PolicyViolationError extends Error {
  readonly statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'PolicyViolationError'
    this.statusCode = statusCode
  }
}

export const assertWithinLimit = (current: number, max: number, message: string): void => {
  if (current > max) {
    throw new PolicyViolationError(message)
  }
}

export const assertBelowLimit = (current: number, max: number, message: string): void => {
  if (current >= max) {
    throw new PolicyViolationError(message)
  }
}

export const assertMaxLength = (value: string, max: number, fieldLabel: string): string => {
  const trimmed = value.trim()
  if (trimmed.length > max) {
    throw new PolicyViolationError(`${fieldLabel} must be at most ${max} characters`)
  }
  return trimmed
}
