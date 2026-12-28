import {
  applyColorSchemeToDocument,
  persistColorSchemePreference,
  readStoredColorScheme,
  readSystemColorScheme,
} from '@revolyutsiya/toolkit'
import {
  callTelegramWebAppMethod,
  getTelegramWebApp,
  supportsTelegramWebAppThemeColors,
} from './telegramWebAppDialogs'

export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'tr-theme'

const THEME_COLOR_META: Record<Theme, string> = {
  light: '#f4f6fa',
  dark: '#12141a',
}

const isBrowser = () => typeof window !== 'undefined'

export const readSystemTheme = (): Theme => readSystemColorScheme()

export const readTelegramTheme = (): Theme | null => {
  if (!isBrowser()) {
    return null
  }

  const colorScheme = window.Telegram?.WebApp?.colorScheme
  return colorScheme === 'dark' || colorScheme === 'light' ? colorScheme : null
}

const readStoredTheme = (): Theme | null => {
  if (!isBrowser()) return null
  return readStoredColorScheme(window.localStorage, THEME_STORAGE_KEY)
}

const persistTheme = (theme: Theme) => {
  if (!isBrowser()) return
  persistColorSchemePreference(window.localStorage, THEME_STORAGE_KEY, theme)
}

const syncTelegramChromeColors = (theme: Theme) => {
  if (!isBrowser()) {
    return
  }

  const webApp = getTelegramWebApp()
  if (!webApp || !supportsTelegramWebAppThemeColors(webApp)) {
    return
  }

  const color = THEME_COLOR_META[theme]
  callTelegramWebAppMethod(() => webApp.setHeaderColor?.(color))
  callTelegramWebAppMethod(() => webApp.setBackgroundColor?.(color))
}

export const resolveEffectiveTheme = (): Theme => {
  return readStoredTheme() ?? readTelegramTheme() ?? readSystemTheme()
}

export const applyThemeToDocument = (theme: Theme) => {
  if (!isBrowser()) return
  applyColorSchemeToDocument(document, theme, THEME_COLOR_META[theme])
  syncTelegramChromeColors(theme)
}

let currentTheme: Theme = 'light'
const listeners = new Set<(theme: Theme) => void>()

export const getCurrentTheme = (): Theme => currentTheme

export const subscribeTheme = (listener: (theme: Theme) => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const notifyTheme = (theme: Theme) => {
  currentTheme = theme
  listeners.forEach((listener) => listener(theme))
}

export const initTheme = (): Theme => {
  const theme = resolveEffectiveTheme()
  applyThemeToDocument(theme)
  notifyTheme(theme)
  return theme
}

export const syncThemeFromStorage = (): Theme => {
  const theme = resolveEffectiveTheme()
  applyThemeToDocument(theme)
  notifyTheme(theme)
  return theme
}

export const setTheme = (theme: Theme) => {
  persistTheme(theme)
  applyThemeToDocument(theme)
  notifyTheme(theme)
}

export const toggleTheme = () => {
  const next: Theme = currentTheme === 'dark' ? 'light' : 'dark'
  setTheme(next)
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready?: () => void
        expand?: () => void
        disableVerticalSwipes?: () => void
        version?: string
        isVersionAtLeast?: (version: string) => boolean
        colorScheme?: 'light' | 'dark'
        initData?: string
        themeParams?: Record<string, string>
        setHeaderColor?: (color: string) => void
        setBackgroundColor?: (color: string) => void
        onEvent?: (event: string, callback: () => void) => void
        offEvent?: (event: string, callback: () => void) => void
        HapticFeedback?: {
          impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void
        }
        showPopup?: (params: { message: string }) => void
        showAlert?: (message: string, callback?: () => void) => void
        showConfirm?: (message: string, callback?: (confirmed: boolean) => void) => void
        openLink?: (url: string, options?: { try_instant_view?: boolean }) => void
        openInvoice?: (
          url: string,
          callback?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void,
        ) => void
      }
    }
  }
}
