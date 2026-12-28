import { describe, expect, it } from 'vitest'
import { resolveDevAuthUser } from './resolveDevAuthUser'

describe('resolveDevAuthUser', () => {
  it('returns a trimmed stub identity on localhost dev', () => {
    expect(
      resolveDevAuthUser({
        isDev: true,
        isProd: false,
        hostname: 'localhost',
        userId: 'dev-local-agent',
        name: 'Dev',
        email: 'dev@localhost',
      }),
    ).toEqual({
      id: 'dev-local-agent',
      name: 'Dev',
      email: 'dev@localhost',
      source: 'dev-stub',
    })
  })

  it('omits blank name and email', () => {
    expect(
      resolveDevAuthUser({
        isDev: true,
        isProd: false,
        hostname: '127.0.0.1',
        userId: '  dev-local-agent  ',
        name: '  ',
        email: '',
      }),
    ).toEqual({
      id: 'dev-local-agent',
      source: 'dev-stub',
    })
  })

  it('returns null in production', () => {
    expect(
      resolveDevAuthUser({
        isDev: true,
        isProd: true,
        hostname: 'localhost',
        userId: 'x',
      }),
    ).toBeNull()
  })
})
