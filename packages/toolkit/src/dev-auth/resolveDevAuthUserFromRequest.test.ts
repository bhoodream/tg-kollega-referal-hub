import { afterEach, describe, expect, it } from 'vitest'
import { resolveDevAuthUserFromRequest } from './resolveDevAuthUserFromRequest'

const runtime = { isDev: true, isProd: false }

describe('resolveDevAuthUserFromRequest', () => {
  afterEach(() => {
    delete process.env.DEV_AUTH_USER
    delete process.env.DEV_AUTH_NAME
    delete process.env.DEV_AUTH_EMAIL
  })

  it('returns null without a request', () => {
    process.env.DEV_AUTH_USER = 'dev-local-agent'
    expect(resolveDevAuthUserFromRequest(undefined, runtime)).toBeNull()
  })

  it('builds a stub from the request host and DEV_AUTH env', () => {
    process.env.DEV_AUTH_USER = 'dev-local-agent'
    process.env.DEV_AUTH_NAME = 'Dev'
    process.env.DEV_AUTH_EMAIL = 'dev@localhost'
    expect(
      resolveDevAuthUserFromRequest(new Request('http://localhost/api'), runtime),
    ).toEqual({
      id: 'dev-local-agent',
      name: 'Dev',
      email: 'dev@localhost',
      source: 'dev-stub',
    })
  })

  it('returns null for a non-dev host', () => {
    process.env.DEV_AUTH_USER = 'dev-local-agent'
    expect(
      resolveDevAuthUserFromRequest(new Request('https://example.com/'), runtime),
    ).toBeNull()
  })
})
