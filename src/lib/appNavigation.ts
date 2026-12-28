import { navigate } from 'astro:transitions/client'
import type { AppStackEntry } from './appStackTypes'
import { OPPORTUNITIES_PATH, REQUESTS_PATH, resolveAppTab } from './appRoutes'
import { isUuid } from './publicIdGeneration'
import { schedulePendingStackEntry } from './pendingStackNavigation'

export type MiniappStartPayload =
  | { kind: 'opportunity'; id: string }
  | { kind: 'request'; id: string }

export type MiniappStartTarget = {
  path: string
  stackEntry: AppStackEntry
}

const OPPORTUNITY_START_PREFIX = 'opp_'
const REQUEST_START_PREFIX = 'req_'

export function requiresFullReload(href: string): boolean {
  if (!href) {
    return false
  }

  if (href.startsWith('/api/')) {
    return true
  }

  if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('//')) {
    return true
  }

  if (href.startsWith('mailto:') || href.startsWith('tel:')) {
    return true
  }

  return false
}

export function navigateToAppRoute(path: string): void {
  if (typeof window === 'undefined') {
    return
  }

  if (requiresFullReload(path)) {
    window.location.assign(path)
    return
  }

  try {
    void navigate(path)
  } catch {
    window.location.assign(path)
  }
}

export function parseMiniappStartParam(value?: string | null): MiniappStartPayload | null {
  const raw = (value ?? '').trim()
  if (raw.startsWith(OPPORTUNITY_START_PREFIX)) {
    const id = raw.slice(OPPORTUNITY_START_PREFIX.length)
    return isUuid(id) ? { kind: 'opportunity', id } : null
  }
  if (raw.startsWith(REQUEST_START_PREFIX)) {
    const id = raw.slice(REQUEST_START_PREFIX.length)
    return isUuid(id) ? { kind: 'request', id } : null
  }
  return null
}

export function resolveMiniappStartTarget(
  payload: MiniappStartPayload,
  requestDirection?: 'incoming' | 'outgoing' | null,
): MiniappStartTarget | null {
  if (payload.kind === 'opportunity') {
    return {
      path: OPPORTUNITIES_PATH,
      stackEntry: { id: 'opportunity', opportunityId: payload.id },
    }
  }

  if (requestDirection !== 'incoming' && requestDirection !== 'outgoing') {
    return null
  }

  return {
    path: REQUESTS_PATH,
    stackEntry: { id: 'request', requestId: payload.id, direction: requestDirection },
  }
}

export function readTelegramWebAppStartParam(): string {
  if (typeof window === 'undefined') {
    return ''
  }

  const webApp = window.Telegram?.WebApp as
    | (NonNullable<NonNullable<Window['Telegram']>['WebApp']> & {
        initDataUnsafe?: { start_param?: string }
      })
    | undefined
  const fromUnsafe = webApp?.initDataUnsafe?.start_param
  if (typeof fromUnsafe === 'string' && fromUnsafe.trim()) {
    return fromUnsafe.trim()
  }

  const initData = typeof webApp?.initData === 'string' ? webApp.initData : ''
  if (!initData) {
    return ''
  }

  try {
    return new URLSearchParams(initData).get('start_param')?.trim() ?? ''
  } catch {
    return ''
  }
}

export function navigateMiniappStartTarget(
  target: MiniappStartTarget,
  stack?: { reset: () => void; push: (entry: AppStackEntry) => void },
): void {
  if (typeof window === 'undefined') {
    return
  }

  const currentTab = resolveAppTab(window.location.pathname)
  const targetTab = resolveAppTab(target.path)
  if (stack && currentTab && currentTab === targetTab) {
    stack.reset()
    stack.push(target.stackEntry)
    return
  }

  schedulePendingStackEntry(target.stackEntry)
  navigateToAppRoute(target.path)
}
