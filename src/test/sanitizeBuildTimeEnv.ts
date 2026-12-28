/** Env keys Coolify injects at Docker build time — must not leak into unit tests. */
const EXPLICIT_BUILD_TIME_ENV_KEYS = [
  'PUBLIC_DEV_TELEGRAM_INIT_DATA',
  'TR_APP_MODE',
] as const

const BUILD_TIME_ENV_PREFIXES = ['TR_', 'TELEGRAM_'] as const

export const sanitizeBuildTimeEnv = (): void => {
  for (const key of EXPLICIT_BUILD_TIME_ENV_KEYS) {
    delete process.env[key]
  }

  for (const key of Object.keys(process.env)) {
    if (BUILD_TIME_ENV_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      delete process.env[key]
    }
  }
}
