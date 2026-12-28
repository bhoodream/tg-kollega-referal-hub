import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  resolveEffectiveTheme,
  setTheme,
  toggleTheme,
} from './theme'

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.classList.remove('dark')
  })

  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('prefers stored theme over system', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    expect(resolveEffectiveTheme()).toBe('dark')
  })

  it('falls back to telegram color scheme', () => {
    vi.stubGlobal('Telegram', { WebApp: { colorScheme: 'dark' } })
    expect(resolveEffectiveTheme()).toBe('dark')
  })

  it('applies theme to document', () => {
    applyThemeToDocument('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('skips telegram chrome colors on unsupported webapp version', () => {
    const setBackgroundColor = vi.fn()
    const setHeaderColor = vi.fn()

    vi.stubGlobal('Telegram', {
      WebApp: {
        version: '6.0',
        isVersionAtLeast: () => false,
        setBackgroundColor,
        setHeaderColor,
      },
    })

    applyThemeToDocument('dark')

    expect(setBackgroundColor).not.toHaveBeenCalled()
    expect(setHeaderColor).not.toHaveBeenCalled()
  })

  it('syncs telegram chrome colors on supported webapp version', () => {
    const setBackgroundColor = vi.fn()
    const setHeaderColor = vi.fn()

    vi.stubGlobal('Telegram', {
      WebApp: {
        version: '6.1',
        isVersionAtLeast: (version: string) => version === '6.1',
        setBackgroundColor,
        setHeaderColor,
      },
    })

    applyThemeToDocument('dark')

    expect(setBackgroundColor).toHaveBeenCalledWith('#12141a')
    expect(setHeaderColor).toHaveBeenCalledWith('#12141a')
  })

  it('toggles theme and persists choice', () => {
    setTheme('light')
    toggleTheme()
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
