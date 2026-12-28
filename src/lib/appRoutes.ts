import {
  FEEDBACK_PATH,
  HOME_PATH,
  MEMBERS_PATH,
  OPPORTUNITIES_PATH,
  PROFILE_PATH,
  REQUESTS_PATH,
  type AppTab,
} from './constants'

export {
  FEEDBACK_PATH,
  HOME_PATH,
  MEMBERS_PATH,
  OPPORTUNITIES_PATH,
  PROFILE_PATH,
  REQUESTS_PATH,
} from './constants'

export const ROOT_PATH = '/'

export const APP_TAB_PATHS = [
  HOME_PATH,
  OPPORTUNITIES_PATH,
  REQUESTS_PATH,
  MEMBERS_PATH,
] as const

export type AppTabPath = (typeof APP_TAB_PATHS)[number]

const APP_TAB_BY_PATH: Record<string, AppTab> = {
  [HOME_PATH]: 'home',
  [OPPORTUNITIES_PATH]: 'opportunities',
  [REQUESTS_PATH]: 'requests',
  [MEMBERS_PATH]: 'members',
}

const APP_PATH_BY_TAB: Record<AppTab, AppTabPath> = {
  home: HOME_PATH,
  opportunities: OPPORTUNITIES_PATH,
  requests: REQUESTS_PATH,
  members: MEMBERS_PATH,
}

export function isAppTabPath(path: string): path is AppTabPath {
  return (APP_TAB_PATHS as readonly string[]).includes(path)
}

export function normalizePathname(pathname: string): string {
  if (pathname.endsWith('/') && pathname.length > 1) {
    return pathname.slice(0, -1)
  }
  return pathname
}

export function resolveAppTab(pathname: string): AppTab | null {
  const normalized = normalizePathname(pathname)

  if (normalized === ROOT_PATH) {
    return 'home'
  }

  if (!isAppTabPath(normalized)) {
    return null
  }

  return APP_TAB_BY_PATH[normalized]
}

export function appTabToPath(tab: AppTab): AppTabPath {
  return APP_PATH_BY_TAB[tab]
}
