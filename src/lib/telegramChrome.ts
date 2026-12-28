import { syncThemeFromStorage } from './theme'
import {
  callTelegramWebAppMethod,
  getTelegramWebApp,
  supportsTelegramWebAppBackButton,
  supportsTelegramWebAppDialogs,
  supportsTelegramWebAppHaptics,
  supportsTelegramWebAppVerticalSwipes,
  type TelegramInvoiceStatus,
} from './telegramWebAppDialogs'

export const triggerHaptic = (style: 'light' | 'medium' | 'heavy' = 'light') => {
  if (typeof window === 'undefined') {
    return
  }

  const webApp = getTelegramWebApp()
  if (!webApp || !supportsTelegramWebAppHaptics(webApp)) {
    return
  }

  callTelegramWebAppMethod(() => webApp.HapticFeedback?.impactOccurred?.(style))
}

export const showTelegramPopup = (message: string) => {
  const webApp = getTelegramWebApp()
  if (webApp && supportsTelegramWebAppDialogs(webApp)) {
    if (webApp.showAlert) {
      const shown = callTelegramWebAppMethod(() => webApp.showAlert!(message))
      if (shown) {
        return
      }
    }

    if (webApp.showPopup) {
      const shown = callTelegramWebAppMethod(() => webApp.showPopup!({ message }))
      if (shown) {
        return
      }
    }
  }

  window.alert(message)
}

export const showTelegramConfirm = (message: string): Promise<boolean> => {
  const webApp = getTelegramWebApp()
  if (webApp?.showConfirm && supportsTelegramWebAppDialogs(webApp)) {
    return new Promise((resolve) => {
      const shown = callTelegramWebAppMethod(() =>
        webApp.showConfirm!(message, (confirmed: boolean) => resolve(Boolean(confirmed))),
      )
      if (!shown) {
        resolve(window.confirm(message))
      }
    })
  }

  return Promise.resolve(window.confirm(message))
}

export const initTelegramChrome = () => {
  if (typeof window === 'undefined') {
    return
  }

  const webApp = window.Telegram?.WebApp
  if (!webApp) {
    return
  }

  webApp.ready?.()
  webApp.expand?.()
  if (supportsTelegramWebAppVerticalSwipes(webApp)) {
    webApp.disableVerticalSwipes?.()
  }

  const onThemeChanged = () => {
    syncThemeFromStorage()
  }

  webApp.onEvent?.('themeChanged', onThemeChanged)

  return () => {
    webApp.offEvent?.('themeChanged', onThemeChanged)
  }
}

export const bindTelegramBackButton = (onBack: (() => void) | null): (() => void) => {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const webApp = getTelegramWebApp()
  if (!webApp || !supportsTelegramWebAppBackButton(webApp)) {
    return () => {}
  }

  const backButton = webApp.BackButton
  if (!backButton) {
    return () => {}
  }

  const handleBack = () => {
    onBack?.()
  }

  if (onBack) {
    backButton.show?.()
    backButton.onClick?.(handleBack)
  } else {
    backButton.hide?.()
    backButton.offClick?.(handleBack)
  }

  return () => {
    backButton.offClick?.(handleBack)
    backButton.hide?.()
  }
}

export const openExternalLink = (url: string) => {
  if (typeof window === 'undefined') {
    return
  }

  const webApp = getTelegramWebApp()
  if (webApp?.openLink) {
    const opened = callTelegramWebAppMethod(() => webApp.openLink!(url))
    if (opened) {
      return
    }
  }

  window.open(url, '_blank', 'noopener,noreferrer')
}

export const openTelegramLink = openExternalLink

export const openTelegramInvoice = (
  invoiceUrl: string,
): Promise<TelegramInvoiceStatus> => {
  if (typeof window === 'undefined') {
    return Promise.resolve('failed')
  }

  const webApp = getTelegramWebApp()
  if (!webApp?.openInvoice) {
    return Promise.resolve('failed')
  }

  return new Promise((resolve) => {
    const opened = callTelegramWebAppMethod(() =>
      webApp.openInvoice!(invoiceUrl, (status) => resolve(status)),
    )
    if (!opened) {
      resolve('failed')
    }
  })
}
