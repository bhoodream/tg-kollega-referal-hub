import { localizePolicyMessage } from './apiErrorMessages'
import { FORM_VALIDATION_MESSAGES } from './formValidationMessages'
import { hasMinimumMatchingProfile } from './matchingProfile'
import { assertMaxLength, PolicyViolationError } from './hubPolicies'

export type FieldValidationResult = true | string

const policyErrorToFieldMessage = (error: unknown): string => {
  if (error instanceof PolicyViolationError) {
    return localizePolicyMessage(error.message) ?? error.message
  }
  return FORM_VALIDATION_MESSAGES.unexpected
}

const validateOptionalHttpsUrlPure = (
  value: string | null | undefined,
  fieldLabel: string,
  maxUrlLength: number,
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

  assertMaxLength(trimmed, maxUrlLength, fieldLabel)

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

export const validateRequiredText = (value: string | null | undefined): FieldValidationResult => {
  if (!value?.trim()) {
    return FORM_VALIDATION_MESSAGES.required
  }
  return true
}

export const validateOptionalHttpsUrlField = (
  value: string | null | undefined,
  fieldLabel: string,
  maxUrlLength: number,
): FieldValidationResult => {
  try {
    validateOptionalHttpsUrlPure(value, fieldLabel, maxUrlLength)
    return true
  } catch (error) {
    return policyErrorToFieldMessage(error)
  }
}

export const validateSkillIdsField = (
  skillIds: string[] | null | undefined,
  maxSkills: number,
): FieldValidationResult => {
  const ids = skillIds ?? []
  if (ids.length > maxSkills) {
    return (
      localizePolicyMessage(`At most ${maxSkills} skills allowed`) ??
      `Можно выбрать не более ${maxSkills} навыков`
    )
  }
  return true
}

export const validateExperienceYearsField = (
  raw: string,
  maxYears: number,
): FieldValidationResult => {
  const trimmed = raw.trim()
  if (!trimmed) {
    return true
  }

  const parsed = Number(trimmed)
  if (!Number.isInteger(parsed)) {
    return FORM_VALIDATION_MESSAGES.invalidExperienceYears
  }

  if (parsed < 0 || parsed > maxYears) {
    return (
      localizePolicyMessage(`Experience years must be between 0 and ${maxYears}`) ??
      `Опыт работы — от 0 до ${maxYears} лет`
    )
  }

  return true
}

export const validateMinimumMatchingProfileField = (input: {
  headline: string
  roleId?: string | null
  gradeId?: string | null
  skillIds?: string[]
}): FieldValidationResult => {
  if (!hasMinimumMatchingProfile(input)) {
    return FORM_VALIDATION_MESSAGES.minimumMatchingProfile
  }
  return true
}

export const validateRatingField = (value: number): FieldValidationResult => {
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return FORM_VALIDATION_MESSAGES.ratingRequired
  }
  return true
}
