import { isDevAuthHost } from './isDevAuthHost'

export function isDevAuthEnabled(input: {
  isDev: boolean
  isProd: boolean
  hostname: string
  userId: string | undefined
}): boolean {
  if (input.isProd || !input.isDev) return false
  const userId = input.userId?.trim()
  if (!userId) return false
  return isDevAuthHost(input.hostname)
}
