import { getOptionalEnv } from '@revolyutsiya/toolkit'
import { getHubConfig } from './hubConfig'

export type TelegramConfig = {
  botToken: string
  chatId: string
  webAppUrl: string
  miniappUrl: string
  apiBaseUrl: string
}

export const getTelegramApiBaseUrl = (): string => {
  const configured = getOptionalEnv('TELEGRAM_API_BASE_URL')?.trim()
  if (!configured) {
    return 'https://api.telegram.org'
  }
  return configured.replace(/\/$/, '')
}

export const getTelegramConfig = (): TelegramConfig => {
  const { telegram } = getHubConfig()
  return {
    ...telegram,
    apiBaseUrl: getTelegramApiBaseUrl(),
  }
}
