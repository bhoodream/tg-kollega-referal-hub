import { describe, expect, it } from 'vitest'
import {
  HOME_PATH,
  MEMBERS_PATH,
  OPPORTUNITIES_PATH,
  REQUESTS_PATH,
  ROOT_PATH,
  appTabToPath,
  isAppTabPath,
  normalizePathname,
  resolveAppTab,
} from './appRoutes'

describe('appRoutes', () => {
  it('resolves root to home', () => {
    expect(resolveAppTab(ROOT_PATH)).toBe('home')
    expect(resolveAppTab('/')).toBe('home')
  })

  it('resolves tab paths', () => {
    expect(resolveAppTab(HOME_PATH)).toBe('home')
    expect(resolveAppTab(OPPORTUNITIES_PATH)).toBe('opportunities')
    expect(resolveAppTab(REQUESTS_PATH)).toBe('requests')
    expect(resolveAppTab(MEMBERS_PATH)).toBe('members')
  })

  it('normalizes trailing slashes', () => {
    expect(normalizePathname('/requests/')).toBe('/requests')
    expect(resolveAppTab('/requests/')).toBe('requests')
  })

  it('returns null for unknown paths', () => {
    expect(resolveAppTab('/api/auth/session')).toBeNull()
    expect(resolveAppTab('/profile')).toBeNull()
    expect(resolveAppTab('/unknown')).toBeNull()
    expect(resolveAppTab('/feedback')).toBeNull()
  })

  it('maps tabs back to paths', () => {
    expect(appTabToPath('home')).toBe(HOME_PATH)
    expect(appTabToPath('requests')).toBe(REQUESTS_PATH)
    expect(appTabToPath('members')).toBe(MEMBERS_PATH)
  })

  it('validates tab paths', () => {
    expect(isAppTabPath(HOME_PATH)).toBe(true)
    expect(isAppTabPath(REQUESTS_PATH)).toBe(true)
    expect(isAppTabPath('/profile')).toBe(false)
  })
})
