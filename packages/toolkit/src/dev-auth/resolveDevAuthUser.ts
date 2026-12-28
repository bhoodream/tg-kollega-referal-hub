import { isDevAuthEnabled } from './isDevAuthEnabled'

export function resolveDevAuthUser(input: {
  isDev: boolean
  isProd: boolean
  hostname: string
  userId: string | undefined
  name?: string
  email?: string
}): { id: string; name?: string; email?: string; source: 'dev-stub' } | null {
  if (!isDevAuthEnabled(input)) return null
  const id = input.userId!.trim()
  const name = input.name?.trim() || undefined
  const email = input.email?.trim() || undefined
  return {
    id,
    ...(name ? { name } : {}),
    ...(email ? { email } : {}),
    source: 'dev-stub',
  }
}
