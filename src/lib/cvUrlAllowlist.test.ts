import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ALLOWED_CV_HOSTS,
  isAllowedCvUrl,
  parseAllowedCvHosts,
  readOpenableCvUrl,
} from './cvUrlAllowlist'

describe('cvUrlAllowlist', () => {
  it('parses a comma-separated host list', () => {
    expect(parseAllowedCvHosts('hh.ru, LinkedIn.com')).toEqual(['hh.ru', 'linkedin.com'])
  })

  it('falls back to the default allowlist when the env value is empty', () => {
    expect(parseAllowedCvHosts('')).toEqual([...DEFAULT_ALLOWED_CV_HOSTS])
    expect(parseAllowedCvHosts(undefined)).toEqual([...DEFAULT_ALLOWED_CV_HOSTS])
  })

  it('accepts https urls on an allowlisted host and its subdomains', () => {
    expect(isAllowedCvUrl('https://hh.ru/resume/1', ['hh.ru'])).toBe(true)
    expect(isAllowedCvUrl('https://spb.hh.ru/resume/1', ['hh.ru'])).toBe(true)
    expect(isAllowedCvUrl('https://www.linkedin.com/in/ada', ['linkedin.com'])).toBe(true)
  })

  it('rejects hosts outside the allowlist and lookalike suffixes', () => {
    expect(isAllowedCvUrl('https://evil.example/phish', ['hh.ru'])).toBe(false)
    expect(isAllowedCvUrl('https://evilhh.ru/resume', ['hh.ru'])).toBe(false)
    expect(isAllowedCvUrl('https://hh.ru.evil.example/resume', ['hh.ru'])).toBe(false)
    expect(isAllowedCvUrl('http://hh.ru/resume', ['hh.ru'])).toBe(false)
  })

  it('rejects urls that embed credentials and accepts a plain https allowlisted url', () => {
    expect(isAllowedCvUrl('https://user:pass@hh.ru/resume', ['hh.ru'])).toBe(false)
    expect(isAllowedCvUrl('https://hh.ru/resume', ['hh.ru'])).toBe(true)
  })

  it('returns an openable cv url only when the host is allowlisted', () => {
    expect(readOpenableCvUrl('https://hh.ru/resume/1', ['hh.ru'])).toBe('https://hh.ru/resume/1')
    expect(readOpenableCvUrl('https://evil.example/phish', ['hh.ru'])).toBeNull()
    expect(readOpenableCvUrl('  ', ['hh.ru'])).toBeNull()
  })
})
