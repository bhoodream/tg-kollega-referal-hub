import { getEnv } from '@revolyutsiya/toolkit'
import { buildTelegramInitData, DEMO_TELEGRAM_USER } from './buildTelegramInitData'

/** Kept for seed scripts / local helpers. App mode `demo` is removed. */
export const DEMO_INIT_DATA_AUTH_DATE = 1

let cachedDemoInitData: string | null = null

export const resolveDemoInitData = async (): Promise<string> => {
  if (cachedDemoInitData) {
    return cachedDemoInitData
  }

  cachedDemoInitData = await buildTelegramInitData({
    botToken: getEnv('TELEGRAM_BOT_TOKEN'),
    user: DEMO_TELEGRAM_USER,
    authDate: DEMO_INIT_DATA_AUTH_DATE,
  })

  return cachedDemoInitData
}

export const isDemoInitData = async (_initData: string): Promise<boolean> => false

export const clearDemoInitDataCacheForTests = (): void => {
  cachedDemoInitData = null
}
