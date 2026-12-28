import { getOptionalEnv } from '../environment/env'
import { resolveDevAuthUser } from './resolveDevAuthUser'

export function resolveDevAuthUserFromRequest(
  request: Request | undefined,
  runtime: { isDev: boolean; isProd: boolean },
) {
  if (!request) return null
  return resolveDevAuthUser({
    isDev: runtime.isDev,
    isProd: runtime.isProd,
    hostname: new URL(request.url).hostname,
    userId: getOptionalEnv('DEV_AUTH_USER'),
    name: getOptionalEnv('DEV_AUTH_NAME'),
    email: getOptionalEnv('DEV_AUTH_EMAIL'),
  })
}
