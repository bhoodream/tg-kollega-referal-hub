import { getOptionalEnv } from '@revolyutsiya/toolkit'

let cachedProxyUrl: string | undefined | null = null

const readProxyUrl = (): string | undefined => {
  const telegramProxy = getOptionalEnv('TELEGRAM_HTTPS_PROXY')?.trim()
  if (telegramProxy) {
    return telegramProxy
  }

  const httpsProxy = getOptionalEnv('HTTPS_PROXY')?.trim()
  if (httpsProxy) {
    return httpsProxy
  }

  return getOptionalEnv('HTTP_PROXY')?.trim()
}

export const getTelegramHttpsProxy = (): string | undefined => {
  if (cachedProxyUrl === null) {
    cachedProxyUrl = readProxyUrl()
  }
  return cachedProxyUrl
}

export const clearTelegramProxyConfigCacheForTests = (): void => {
  cachedProxyUrl = null
}
