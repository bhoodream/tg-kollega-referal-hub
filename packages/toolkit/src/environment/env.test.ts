import { afterEach, describe, expect, it, vi } from 'vitest'
import { getEnv, getOptionalEnv } from './env'

describe('getOptionalEnv', () => {
  const envBackup = { ...process.env }

  afterEach(() => {
    process.env = envBackup
    vi.unstubAllEnvs()
  })

  it('reads from import.meta.env when process.env is unset', () => {
    delete process.env.DIRECTUS_TOKEN
    vi.stubEnv('DIRECTUS_TOKEN', 'secret-token')

    expect(getOptionalEnv('DIRECTUS_TOKEN')).toBe('secret-token')
  })

  it('returns undefined when env is missing', () => {
    delete process.env.DIRECTUS_TOKEN
    vi.stubEnv('DIRECTUS_TOKEN', '')

    expect(getOptionalEnv('DIRECTUS_TOKEN')).toBeUndefined()
  })
})

describe('getEnv', () => {
  const envBackup = { ...process.env }

  afterEach(() => {
    process.env = envBackup
    vi.unstubAllEnvs()
  })

  it('throws when required env is missing', () => {
    delete process.env.MISSING_ENV_KEY
    vi.stubEnv('MISSING_ENV_KEY', '')

    expect(() => getEnv('MISSING_ENV_KEY')).toThrow(
      'Environment variable MISSING_ENV_KEY is required but not set',
    )
  })
})
