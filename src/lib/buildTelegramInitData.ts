import { sign } from '@tma.js/init-data-node'
import type { User } from '@tma.js/types'
import type { ParsedTelegramUser } from './validateTelegramInitData'

export type BuildTelegramInitDataInput = {
  botToken: string
  user?: User
  authDate?: number
}

export const DEMO_TELEGRAM_USER: ParsedTelegramUser = {
  id: 900_000_001,
  first_name: 'Демо',
  last_name: 'Тестов',
  username: 'demo_tr',
  language_code: 'ru',
}

export const buildTelegramInitData = async ({
  botToken,
  user = DEMO_TELEGRAM_USER,
  authDate = Math.floor(Date.now() / 1000),
}: BuildTelegramInitDataInput): Promise<string> =>
  sign({ user }, botToken, new Date(authDate * 1000))
