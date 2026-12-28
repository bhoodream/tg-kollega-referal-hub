import { describe, expect, it } from 'vitest'
import { formatEnvValue, parseQuotedEnvValue } from './formatEnvValue'

describe('formatEnvValue', () => {
  it('wraps value in double quotes and escapes inner quotes', () => {
    const value = 'user=1&signature=&hash=abc"def'
    expect(formatEnvValue(value)).toBe('"user=1&signature=&hash=abc\\"def"')
    expect(parseQuotedEnvValue(formatEnvValue(value))).toBe(value)
  })
})
