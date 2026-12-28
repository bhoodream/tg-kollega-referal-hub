import { describe, expect, it } from 'vitest'
import {
  DEV_AUTH_OPT_OUT_COOKIE,
  devAuthOptOutToken,
  isDevAuthOptedOut,
  setDevAuthOptOut,
} from './devAuthOptOut'

describe('devAuthOptOut', () => {
  it('matches only the token for this process', () => {
    const token = devAuthOptOutToken()
    expect(token.startsWith('off:')).toBe(true)
    expect(isDevAuthOptedOut({ get: () => ({ value: token }) })).toBe(true)
    expect(isDevAuthOptedOut({ get: () => ({ value: 'off:other' }) })).toBe(false)
    expect(isDevAuthOptedOut({})).toBe(false)
  })

  it('writes an httpOnly cookie for the current token', () => {
    const writes: Array<{ name: string; value: string; options: unknown }> = []
    setDevAuthOptOut({
      set: (name, value, options) => {
        writes.push({ name, value, options })
      },
    })
    expect(writes).toEqual([
      {
        name: DEV_AUTH_OPT_OUT_COOKIE,
        value: devAuthOptOutToken(),
        options: { path: '/', httpOnly: true, sameSite: 'lax' },
      },
    ])
  })
})
