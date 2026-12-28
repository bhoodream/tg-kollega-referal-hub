export const DEV_AUTH_OPT_OUT_COOKIE = 'dev_auth'

const bootId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

type DevAuthCookieReader = {
  get?: (name: string) => { value?: string } | undefined
}

type DevAuthCookieWriter = {
  set: (
    name: string,
    value: string,
    options: { path: string; httpOnly: boolean; sameSite: 'lax' },
  ) => void
}

export function devAuthOptOutToken(): string {
  return `off:${bootId}`
}

export function isDevAuthOptedOut(cookies: DevAuthCookieReader): boolean {
  return cookies.get?.(DEV_AUTH_OPT_OUT_COOKIE)?.value === devAuthOptOutToken()
}

export function setDevAuthOptOut(cookies: DevAuthCookieWriter): void {
  cookies.set(DEV_AUTH_OPT_OUT_COOKIE, devAuthOptOutToken(), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
  })
}
