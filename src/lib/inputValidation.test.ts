import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearHubConfigCacheForTests } from './hubConfig'
import { PolicyViolationError } from './hubPolicies'
import {
  validateDictionaryName,
  validateExperienceYears,
  validateOptionalHttpsUrl,
  validateProfileInput,
  validateSkillIds,
} from './inputValidation'

describe('inputValidation', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    process.env = {
      ...envBackup,
      TELEGRAM_BOT_TOKEN: 'token',
      TELEGRAM_CHAT_ID: '-1',
      TELEGRAM_WEBAPP_URL: 'https://example.com',
    }
    clearHubConfigCacheForTests()
  })

  afterEach(() => {
    process.env = envBackup
    clearHubConfigCacheForTests()
  })

  it('accepts https urls', () => {
    expect(validateOptionalHttpsUrl('https://example.com/path', 'URL')).toBe(
      'https://example.com/path',
    )
  })

  it('rejects non-https urls', () => {
    expect(() => validateOptionalHttpsUrl('http://example.com', 'URL')).toThrow(
      PolicyViolationError,
    )
  })

  it('rejects javascript urls', () => {
    expect(() => validateOptionalHttpsUrl('javascript:alert(1)', 'URL')).toThrow(
      PolicyViolationError,
    )
  })

  it('accepts a cv url whose host is on the default allowlist', () => {
    expect(
      validateProfileInput({
        headline: 'Backend engineer',
        cvUrl: 'https://hh.ru/resume/abc',
      }).cvUrl,
    ).toBe('https://hh.ru/resume/abc')
  })

  it('accepts a cv url on a subdomain of an allowlisted host', () => {
    expect(
      validateProfileInput({
        headline: 'Backend engineer',
        cvUrl: 'https://spb.hh.ru/resume/abc',
      }).cvUrl,
    ).toBe('https://spb.hh.ru/resume/abc')
  })

  it('rejects a cv url whose host is outside the allowlist', () => {
    expect(() =>
      validateProfileInput({
        headline: 'Backend engineer',
        cvUrl: 'https://evil.example/phish',
      }),
    ).toThrow(PolicyViolationError)
  })

  it('accepts a cv url when TR_ALLOWED_CV_HOSTS includes its host', () => {
    process.env.TR_ALLOWED_CV_HOSTS = 'cv.example.org,hh.ru'
    clearHubConfigCacheForTests()

    expect(
      validateProfileInput({
        headline: 'Backend engineer',
        cvUrl: 'https://cv.example.org/me.pdf',
      }).cvUrl,
    ).toBe('https://cv.example.org/me.pdf')
  })

  it('still accepts a non-cv https url outside the cv allowlist', () => {
    expect(validateOptionalHttpsUrl('https://example.com/path', 'URL')).toBe(
      'https://example.com/path',
    )
  })

  it('limits skill count', () => {
    expect(() => validateSkillIds(Array.from({ length: 16 }, (_, i) => String(i + 1)))).toThrow(
      PolicyViolationError,
    )
  })

  it('accepts canonical string skill ids', () => {
    expect(validateSkillIds(['1', '30'])).toEqual(['1', '30'])
  })

  it('accepts integer skill ids and omitted skill ids', () => {
    expect(validateSkillIds([1, 30] as unknown as string[])).toEqual(['1', '30'])
    expect(validateSkillIds(undefined)).toEqual([])
    expect(validateSkillIds(null)).toEqual([])
  })

  it.each(['12', { 0: '1' }, 12, true])('rejects non-array skillIds %j', (skillIds) => {
    expect(() => validateSkillIds(skillIds as unknown as string[])).toThrow(PolicyViolationError)
    expect(() => validateSkillIds(skillIds as unknown as string[])).toThrow(
      'skillIds must be an array of ids',
    )
  })

  it.each([[['1a']], [['01']], [['']], [[1.5]], [[0]], [[-1]], [[true]], [[null]]])(
    'rejects non-canonical skill id list %j',
    (skillIds) => {
      expect(() => validateSkillIds(skillIds as unknown as string[])).toThrow(PolicyViolationError)
      expect(() => validateSkillIds(skillIds as unknown as string[])).toThrow(
        'skillIds must contain only integer ids',
      )
    },
  )

  it.each([[[2147483648]], [['2147483648']]])(
    'rejects skill id outside int32 %j',
    (skillIds) => {
      expect(() => validateSkillIds(skillIds as unknown as string[])).toThrow(PolicyViolationError)
      expect(() => validateSkillIds(skillIds as unknown as string[])).toThrow(
        'skillIds must contain only integer ids',
      )
    },
  )

  it('accepts the int32 max skill id', () => {
    expect(validateSkillIds([2147483647] as unknown as string[])).toEqual(['2147483647'])
    expect(validateSkillIds(['2147483647'])).toEqual(['2147483647'])
  })

  it('rejects skillIds="12" on profile input', () => {
    expect(() =>
      validateProfileInput({
        headline: 'Backend engineer',
        skillIds: '12' as unknown as string[],
      }),
    ).toThrow('skillIds must be an array of ids')
  })

  it('validates experience years range', () => {
    expect(validateExperienceYears(5)).toBe(5)
    expect(() => validateExperienceYears(51)).toThrow(PolicyViolationError)
  })

  it('validates dictionary names', () => {
    expect(validateDictionaryName('Go')).toBe('Go')
    expect(() => validateDictionaryName('1')).toThrow(PolicyViolationError)
    expect(() => validateDictionaryName('!!')).toThrow(PolicyViolationError)
  })

  it('accepts a known searchStatus on profile input', () => {
    expect(
      validateProfileInput({
        headline: 'Backend engineer',
        searchStatus: 'active',
      }).searchStatus,
    ).toBe('active')
  })

  it.each(['nope', '', null])('rejects invalid searchStatus %j on profile input', (searchStatus) => {
    expect(() =>
      validateProfileInput({
        headline: 'Backend engineer',
        searchStatus,
      }),
    ).toThrow(PolicyViolationError)
  })
})
