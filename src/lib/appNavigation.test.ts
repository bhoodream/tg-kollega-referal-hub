import { afterEach, describe, expect, it, vi } from 'vitest'
import { navigate } from 'astro:transitions/client'
import {
  navigateToAppRoute,
  parseMiniappStartParam,
  readTelegramWebAppStartParam,
  requiresFullReload,
  resolveMiniappStartTarget,
} from './appNavigation'

describe('appNavigation', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.mocked(navigate).mockClear()
    vi.unstubAllGlobals()
  })

  it('detects routes that require full reload', () => {
    expect(requiresFullReload('/api/auth/session')).toBe(true)
    expect(requiresFullReload('https://example.com')).toBe(true)
    expect(requiresFullReload('/profile')).toBe(false)
  })

  it('uses astro navigate for in-app routes', () => {
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => {})
    navigateToAppRoute('/profile')
    expect(navigate).toHaveBeenCalledWith('/profile')
    expect(assign).not.toHaveBeenCalled()
  })

  it('falls back to location.assign for api routes', () => {
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => {})
    navigateToAppRoute('/api/auth/session')
    expect(assign).toHaveBeenCalledWith('/api/auth/session')
    expect(navigate).not.toHaveBeenCalled()
  })

  it('parses opportunity and request start payloads', () => {
    expect(parseMiniappStartParam('opp_11111111-1111-4111-8111-111111111111')).toEqual({
      kind: 'opportunity',
      id: '11111111-1111-4111-8111-111111111111',
    })
    expect(parseMiniappStartParam('req_22222222-2222-4222-8222-222222222222')).toEqual({
      kind: 'request',
      id: '22222222-2222-4222-8222-222222222222',
    })
  })

  it('returns null for missing, invalid, or foreign start payloads', () => {
    expect(parseMiniappStartParam(undefined)).toBeNull()
    expect(parseMiniappStartParam('')).toBeNull()
    expect(parseMiniappStartParam('opp_not-a-uuid')).toBeNull()
    expect(parseMiniappStartParam('req_')).toBeNull()
    expect(parseMiniappStartParam('promo_11111111-1111-4111-8111-111111111111')).toBeNull()
    expect(parseMiniappStartParam('11111111-1111-4111-8111-111111111111')).toBeNull()
  })

  it('resolves start targets onto the opportunity card and request screen', () => {
    expect(
      resolveMiniappStartTarget({
        kind: 'opportunity',
        id: '11111111-1111-4111-8111-111111111111',
      }),
    ).toEqual({
      path: '/opportunities',
      stackEntry: { id: 'opportunity', opportunityId: '11111111-1111-4111-8111-111111111111' },
    })
    expect(
      resolveMiniappStartTarget(
        { kind: 'request', id: '22222222-2222-4222-8222-222222222222' },
        'incoming',
      ),
    ).toEqual({
      path: '/requests',
      stackEntry: {
        id: 'request',
        requestId: '22222222-2222-4222-8222-222222222222',
        direction: 'incoming',
      },
    })
    expect(
      resolveMiniappStartTarget({ kind: 'request', id: '22222222-2222-4222-8222-222222222222' }),
    ).toBeNull()
  })

  it('reads start_param from Telegram WebApp initDataUnsafe and initData', () => {
    vi.stubGlobal('Telegram', {
      WebApp: {
        initDataUnsafe: { start_param: 'opp_11111111-1111-4111-8111-111111111111' },
        initData: 'start_param=ignored',
      },
    })
    expect(readTelegramWebAppStartParam()).toBe('opp_11111111-1111-4111-8111-111111111111')

    vi.stubGlobal('Telegram', {
      WebApp: {
        initData: 'user=%7B%7D&start_param=req_22222222-2222-4222-8222-222222222222&hash=abc',
      },
    })
    expect(readTelegramWebAppStartParam()).toBe('req_22222222-2222-4222-8222-222222222222')

    vi.stubGlobal('Telegram', { WebApp: { initData: '' } })
    expect(readTelegramWebAppStartParam()).toBe('')
  })
})
