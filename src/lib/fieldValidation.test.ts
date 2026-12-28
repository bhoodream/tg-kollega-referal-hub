import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTENT_LIMITS } from './hubPolicies'
import { FORM_VALIDATION_MESSAGES } from './formValidationMessages'
import {
  validateExperienceYearsField,
  validateMinimumMatchingProfileField,
  validateOptionalHttpsUrlField,
  validateRequiredText,
  validateSkillIdsField,
} from './fieldValidation'

const limits = DEFAULT_CONTENT_LIMITS

describe('fieldValidation', () => {
  it('rejects empty required text', () => {
    expect(validateRequiredText('')).toBe(FORM_VALIDATION_MESSAGES.required)
    expect(validateRequiredText('   ')).toBe(FORM_VALIDATION_MESSAGES.required)
  })

  it('accepts non-empty required text', () => {
    expect(validateRequiredText('Senior Frontend')).toBe(true)
  })

  it('rejects non-https urls', () => {
    const message = validateOptionalHttpsUrlField('http://example.com', 'URL', limits.url)
    expect(message).not.toBe(true)
    expect(message).toContain('https')
  })

  it('accepts empty optional urls', () => {
    expect(validateOptionalHttpsUrlField('', 'URL', limits.url)).toBe(true)
  })

  it('limits skill count without server env', () => {
    const message = validateSkillIdsField(
      Array.from({ length: limits.skillsCount + 1 }, (_, i) => String(i)),
      limits.skillsCount,
    )
    expect(message).not.toBe(true)
    expect(message).toContain('навык')
  })

  it('accepts empty skill list', () => {
    expect(validateSkillIdsField([], limits.skillsCount)).toBe(true)
  })

  it('rejects invalid experience years', () => {
    expect(validateExperienceYearsField('abc', limits.experienceYearsMax)).not.toBe(true)
  })

  it('accepts empty experience years', () => {
    expect(validateExperienceYearsField('', limits.experienceYearsMax)).toBe(true)
  })

  it('rejects incomplete matching profile', () => {
    const message = validateMinimumMatchingProfileField({
      headline: 'Backend developer',
      roleId: '',
      gradeId: '',
      skillIds: [],
    })
    expect(message).toBe(FORM_VALIDATION_MESSAGES.minimumMatchingProfile)
  })

  it('accepts complete matching profile', () => {
    expect(
      validateMinimumMatchingProfileField({
        headline: 'Backend developer',
        roleId: 'role-1',
        gradeId: '',
        skillIds: [],
      }),
    ).toBe(true)
  })
})
