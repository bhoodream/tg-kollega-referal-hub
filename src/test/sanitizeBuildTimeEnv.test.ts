import { afterEach, describe, expect, it } from 'vitest'
import { sanitizeBuildTimeEnv } from './sanitizeBuildTimeEnv'

describe('sanitizeBuildTimeEnv', () => {
  const envBackup = { ...process.env }

  afterEach(() => {
    process.env = { ...envBackup }
  })

  it('removes Coolify build-time hub and telegram env vars', () => {
    process.env.TR_MAX_SKILLS_COUNT = '20'
    process.env.TR_HUB_STATUS_BADGE = 'beta'
    process.env.TELEGRAM_HTTPS_PROXY = 'http://proxy:10809'
    process.env.TELEGRAM_BOT_TOKEN = 'build-token'
    process.env.TR_APP_MODE = 'normal'
    process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA = 'auth_date=1'
    sanitizeBuildTimeEnv()
    expect(process.env.TR_MAX_SKILLS_COUNT).toBeUndefined()
    expect(process.env.TR_HUB_STATUS_BADGE).toBeUndefined()
    expect(process.env.TELEGRAM_HTTPS_PROXY).toBeUndefined()
    expect(process.env.TELEGRAM_BOT_TOKEN).toBeUndefined()
    expect(process.env.TR_APP_MODE).toBeUndefined()
    expect(process.env.PUBLIC_DEV_TELEGRAM_INIT_DATA).toBeUndefined()
  })

  it('no longer strips legacy DIRECTUS_* vars (removed with the Directus stack)', () => {
    process.env.DIRECTUS_URL = 'https://directus.example.com'
    process.env.DIRECTUS_TOKEN = 'legacy-token'
    sanitizeBuildTimeEnv()
    expect(process.env.DIRECTUS_URL).toBe('https://directus.example.com')
    expect(process.env.DIRECTUS_TOKEN).toBe('legacy-token')
  })

  it('preserves unrelated env vars', () => {
    process.env.PATH = '/usr/bin'
    process.env.HOME = '/root'
    sanitizeBuildTimeEnv()
    expect(process.env.PATH).toBe('/usr/bin')
    expect(process.env.HOME).toBe('/root')
  })
})
