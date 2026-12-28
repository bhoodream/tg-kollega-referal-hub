import { describe, expect, it } from 'vitest'
import { isDevAuthEnabled } from './isDevAuthEnabled'

describe('isDevAuthEnabled', () => {
  it('is on for a non-empty user on localhost in dev', () => {
    expect(
      isDevAuthEnabled({
        isDev: true,
        isProd: false,
        hostname: 'localhost',
        userId: 'dev-local-agent',
      }),
    ).toBe(true)
  })

  it('is off in production even when dev is also true', () => {
    expect(
      isDevAuthEnabled({
        isDev: true,
        isProd: true,
        hostname: 'localhost',
        userId: 'x',
      }),
    ).toBe(false)
  })

  it('is off outside dev', () => {
    expect(
      isDevAuthEnabled({
        isDev: false,
        isProd: false,
        hostname: 'localhost',
        userId: 'x',
      }),
    ).toBe(false)
  })

  it('is off on a non-local host', () => {
    expect(
      isDevAuthEnabled({
        isDev: true,
        isProd: false,
        hostname: 'example.com',
        userId: 'x',
      }),
    ).toBe(false)
  })

  it('is off when the user id is blank', () => {
    expect(
      isDevAuthEnabled({
        isDev: true,
        isProd: false,
        hostname: 'localhost',
        userId: '  ',
      }),
    ).toBe(false)
    expect(
      isDevAuthEnabled({
        isDev: true,
        isProd: false,
        hostname: 'localhost',
        userId: undefined,
      }),
    ).toBe(false)
  })
})
