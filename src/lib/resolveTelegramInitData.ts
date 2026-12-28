import { retrieveRawInitData } from '@telegram-apps/sdk'

export const TELEGRAM_INIT_DATA_STORAGE_KEY = 'tr.telegramInitData'

const readWebAppInitData = (): string => {
  if (typeof window === 'undefined') {
    return ''
  }

  const initData = window.Telegram?.WebApp?.initData
  return typeof initData === 'string' ? initData : ''
}

const readCachedInitData = (): string => {
  if (typeof sessionStorage === 'undefined') {
    return ''
  }

  try {
    return sessionStorage.getItem(TELEGRAM_INIT_DATA_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

const cacheInitData = (initData: string): void => {
  if (typeof sessionStorage === 'undefined') {
    return
  }

  try {
    sessionStorage.setItem(TELEGRAM_INIT_DATA_STORAGE_KEY, initData)
  } catch {
    // Ignore storage quota or privacy mode errors.
  }
}

const readSdkInitData = (): string => {
  try {
    const initData = retrieveRawInitData()
    return typeof initData === 'string' ? initData : ''
  } catch {
    return ''
  }
}

export const resolveTelegramInitData = (): string => {
  const sources = [readWebAppInitData, readSdkInitData, readCachedInitData]

  for (const readSource of sources) {
    const initData = readSource().trim()
    if (initData) {
      cacheInitData(initData)
      return initData
    }
  }

  return ''
}
