const DIALOG_MIN_VERSION = '6.2'
const THEME_COLORS_MIN_VERSION = '6.1'
const HAPTIC_MIN_VERSION = '6.1'
const BACK_BUTTON_MIN_VERSION = '6.1'
const VERTICAL_SWIPES_MIN_VERSION = '7.7'

export type TelegramInvoiceStatus = 'paid' | 'cancelled' | 'failed' | 'pending'

type TelegramWebApp = NonNullable<NonNullable<Window['Telegram']>['WebApp']> & {
  initDataUnsafe?: {
    start_param?: string
  }
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void
  openInvoice?: (url: string, callback?: (status: TelegramInvoiceStatus) => void) => void
  BackButton?: {
    show?: () => void
    hide?: () => void
    onClick?: (handler: () => void) => void
    offClick?: (handler: () => void) => void
  }
}

const compareVersions = (left: string, right: string): number => {
  const leftParts = left.split('.').map((part) => Number.parseInt(part, 10) || 0)
  const rightParts = right.split('.').map((part) => Number.parseInt(part, 10) || 0)
  const length = Math.max(leftParts.length, rightParts.length)

  for (let index = 0; index < length; index += 1) {
    const diff = (leftParts[index] ?? 0) - (rightParts[index] ?? 0)
    if (diff !== 0) {
      return diff
    }
  }

  return 0
}

export const getTelegramWebApp = (): TelegramWebApp | undefined => {
  if (typeof window === 'undefined') {
    return undefined
  }

  return window.Telegram?.WebApp
}

export const isTelegramWebAppVersionAtLeast = (
  webApp: TelegramWebApp,
  version: string,
): boolean => {
  if (webApp.isVersionAtLeast?.(version)) {
    return true
  }

  if (!webApp.version) {
    return false
  }

  return compareVersions(webApp.version, version) >= 0
}

export const supportsTelegramWebAppThemeColors = (webApp: TelegramWebApp): boolean => {
  return isTelegramWebAppVersionAtLeast(webApp, THEME_COLORS_MIN_VERSION)
}

export const supportsTelegramWebAppHaptics = (webApp: TelegramWebApp): boolean => {
  return isTelegramWebAppVersionAtLeast(webApp, HAPTIC_MIN_VERSION)
}

export const supportsTelegramWebAppDialogs = (webApp: TelegramWebApp): boolean => {
  return isTelegramWebAppVersionAtLeast(webApp, DIALOG_MIN_VERSION)
}

export const supportsTelegramWebAppBackButton = (webApp: TelegramWebApp): boolean => {
  return isTelegramWebAppVersionAtLeast(webApp, BACK_BUTTON_MIN_VERSION)
}

export const supportsTelegramWebAppVerticalSwipes = (webApp: TelegramWebApp): boolean => {
  return isTelegramWebAppVersionAtLeast(webApp, VERTICAL_SWIPES_MIN_VERSION)
}

export const callTelegramWebAppMethod = (call: () => void): boolean => {
  try {
    call()
    return true
  } catch {
    return false
  }
}
