import { getHubConfig } from './hubConfig'
import { assertMaxLength, PolicyViolationError } from './hubPolicies'
import { isAllowedCvUrl } from './cvUrlAllowlist'
import type { SearchStatus } from './types'
import { validateSearchStatus } from './validateSearchStatus'

const LETTER_PATTERN = /[a-zA-Zа-яА-ЯёЁ]/

export const validateOptionalHttpsUrl = (
  value: string | null | undefined,
  fieldLabel: string,
): string | null => {
  if (value === null || value === undefined) {
    return null
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  const lower = trimmed.toLowerCase()
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) {
    throw new PolicyViolationError(`${fieldLabel} is not allowed`)
  }

  const maxLength = getHubConfig().policies.content.url
  assertMaxLength(trimmed, maxLength, fieldLabel)

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new PolicyViolationError(`${fieldLabel} must be a valid URL`)
  }

  if (parsed.protocol !== 'https:') {
    throw new PolicyViolationError(`${fieldLabel} must use https`)
  }

  return trimmed
}

export const validateOptionalCvUrl = (
  value: string | null | undefined,
  fieldLabel: string,
): string | null => {
  const url = validateOptionalHttpsUrl(value, fieldLabel)
  if (!url) {
    return null
  }

  if (!isAllowedCvUrl(url, getHubConfig().allowedCvHosts)) {
    throw new PolicyViolationError(`${fieldLabel} host is not allowed`)
  }

  return url
}

const CANONICAL_DICTIONARY_ID = /^[1-9]\d*$/
const INT32_MAX_DICTIONARY_ID = 2147483647

const isCanonicalDictionaryId = (value: unknown): value is number | string => {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 && value <= INT32_MAX_DICTIONARY_ID
  }
  if (typeof value !== 'string' || !CANONICAL_DICTIONARY_ID.test(value)) {
    return false
  }
  return Number(value) <= INT32_MAX_DICTIONARY_ID
}

export const validateOptionalDictionaryId = (
  value: unknown,
  fieldLabel: string,
): string | null => {
  if (value === null || value === undefined) {
    return null
  }
  if (!isCanonicalDictionaryId(value)) {
    throw new PolicyViolationError(`${fieldLabel} must be an integer id or null`)
  }
  return String(value)
}

export const validateOptionalBoolean = (
  value: unknown,
  fieldLabel: string,
): boolean | undefined => {
  if (value === undefined) {
    return undefined
  }
  if (typeof value !== 'boolean') {
    throw new PolicyViolationError(`${fieldLabel} must be a boolean`)
  }
  return value
}

export const validateSkillIds = (skillIds: unknown): string[] => {
  if (skillIds === undefined || skillIds === null) {
    return []
  }
  if (!Array.isArray(skillIds)) {
    throw new PolicyViolationError('skillIds must be an array of ids')
  }

  const ids = skillIds.map((skillId) => {
    if (!isCanonicalDictionaryId(skillId)) {
      throw new PolicyViolationError('skillIds must contain only integer ids')
    }
    return String(skillId)
  })

  const max = getHubConfig().policies.content.skillsCount
  if (ids.length > max) {
    throw new PolicyViolationError(`At most ${max} skills allowed`)
  }
  return ids
}

export const validateExperienceYears = (value: number | null | undefined): number | null => {
  if (value === null || value === undefined) {
    return null
  }

  const max = getHubConfig().policies.content.experienceYearsMax
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new PolicyViolationError(`Experience years must be between 0 and ${max}`)
  }

  return value
}

export const validateDictionaryName = (name: string): string => {
  const max = getHubConfig().policies.content.dictionaryName
  const trimmed = assertMaxLength(name, max, 'Name')

  if (trimmed.length < 2) {
    throw new PolicyViolationError('Name must be at least 2 characters')
  }

  if (!LETTER_PATTERN.test(trimmed)) {
    throw new PolicyViolationError('Name must contain at least one letter')
  }

  return trimmed
}

export const validateOpportunityInput = (input: {
  title: string
  referralBonus?: string | null
  interviewNotes?: string | null
  vacancyUrl?: string | null
  skillIds?: string[]
}): {
  title: string
  referralBonus: string | null
  interviewNotes: string | null
  vacancyUrl: string | null
  skillIds: string[]
} => {
  const { content } = getHubConfig().policies

  return {
    title: assertMaxLength(input.title, content.title, 'Title'),
    referralBonus: input.referralBonus
      ? assertMaxLength(input.referralBonus, content.referralBonus, 'Referral bonus')
      : null,
    interviewNotes: input.interviewNotes
      ? assertMaxLength(input.interviewNotes, content.interviewNotes, 'Interview notes')
      : null,
    vacancyUrl: validateOptionalHttpsUrl(input.vacancyUrl, 'Vacancy URL'),
    skillIds: validateSkillIds(input.skillIds),
  }
}

export const validateProfileInput = (input: {
  headline: string
  cvUrl?: string | null
  profileUrl?: string | null
  skillIds?: unknown
  experienceYears?: number | null
  searchStatus?: unknown
}): {
  headline: string
  cvUrl: string | null
  profileUrl: string | null
  skillIds: string[]
  experienceYears: number | null
  searchStatus: SearchStatus | undefined
} => {
  const { content } = getHubConfig().policies

  return {
    headline: assertMaxLength(input.headline, content.headline, 'Headline'),
    cvUrl: validateOptionalCvUrl(input.cvUrl, 'CV URL'),
    profileUrl: validateOptionalHttpsUrl(input.profileUrl, 'Profile URL'),
    skillIds: validateSkillIds(input.skillIds),
    experienceYears: validateExperienceYears(input.experienceYears),
    searchStatus:
      input.searchStatus === undefined ? undefined : validateSearchStatus(input.searchStatus),
  }
}

export const validateRequestMessage = (message: string | undefined): string | null => {
  if (!message?.trim()) {
    return null
  }
  return assertMaxLength(message, getHubConfig().policies.content.requestMessage, 'Message')
}

export const validateFeedbackText = (text: string): string =>
  assertMaxLength(text, getHubConfig().policies.content.feedbackText, 'Feedback')
