import { parse as parseInitData, validate as validateInitData } from '@tma.js/init-data-node'
import type { User } from '@tma.js/types'

export type ParsedTelegramUser = User

export type ParsedInitData = {
  user: ParsedTelegramUser
  auth_date: number
  hash: string
  raw: string
}

export class TelegramInitDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TelegramInitDataError'
  }
}

const getValidationErrorType = (error: unknown): string | null => {
  if (!error || typeof error !== 'object' || !('constructor' in error)) {
    return null
  }

  const name = (error as { constructor?: { name?: string } }).constructor?.name
  return typeof name === 'string' ? name : null
}

const mapInitDataValidationError = (error: unknown): TelegramInitDataError => {
  switch (getValidationErrorType(error)) {
    case 'SignatureInvalidError':
      return new TelegramInitDataError('initData signature mismatch')
    case 'SignatureMissingError':
      return new TelegramInitDataError('hash is missing')
    case 'AuthDateInvalidError':
      return new TelegramInitDataError('auth_date is invalid')
    case 'ExpiredError':
      return new TelegramInitDataError('initData expired')
    case 'ValiError':
    case 'ParseInitDataQueryError':
      return new TelegramInitDataError('Invalid Telegram initData')
    default:
      if (error instanceof Error && error.message) {
        return new TelegramInitDataError(error.message)
      }
      return new TelegramInitDataError('initData validation failed')
  }
}

const toParsedInitData = (initData: string): ParsedInitData => {
  const parsed = parseInitData(initData)
  if (!parsed.user) {
    throw new TelegramInitDataError('user is missing')
  }

  return {
    user: parsed.user,
    auth_date: Math.floor(parsed.auth_date.getTime() / 1000),
    hash: parsed.hash,
    raw: initData,
  }
}

export const parseTelegramUser = (userJson: string): ParsedTelegramUser => {
  const parsed = JSON.parse(userJson) as Partial<ParsedTelegramUser>
  if (typeof parsed.id !== 'number' || typeof parsed.first_name !== 'string') {
    throw new TelegramInitDataError('Invalid user payload in initData')
  }
  return parsed as ParsedTelegramUser
}

export const validateTelegramInitData = async (
  initData: string,
  botToken: string,
  maxAgeSeconds = 86_400,
): Promise<ParsedInitData> => {
  if (!initData.trim()) {
    throw new TelegramInitDataError('initData is empty')
  }

  try {
    validateInitData(initData, botToken, { expiresIn: maxAgeSeconds })
    return toParsedInitData(initData)
  } catch (error) {
    if (error instanceof TelegramInitDataError) {
      throw error
    }
    throw mapInitDataValidationError(error)
  }
}

export const formatDisplayName = (user: ParsedTelegramUser): string => {
  const parts = [user.first_name, user.last_name].filter(Boolean)
  return parts.join(' ').trim() || user.username || `user-${user.id}`
}
