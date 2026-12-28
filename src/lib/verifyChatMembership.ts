import { getHubConfig, isDevMembershipBypassEnabled } from './hubConfig'
import {
  resolveChatMembershipResult,
  type ChatMembershipCheckResult,
  type TelegramGetChatMemberResponse,
} from './resolveChatMembershipResult'
import { getTelegramApiBaseUrl } from './telegramConfig'
import { telegramFetch } from './telegramFetch'
import { getTelegramHttpsProxy } from './telegramProxy'

const membershipCache = new Map<string, { ok: boolean; expiresAt: number }>()

const getCacheTtlMs = (): number => getHubConfig().policies.membershipCacheTtlSec * 1000

export class ChatMembershipError extends Error {
  readonly status: number

  constructor(message: string, status = 403) {
    super(message)
    this.name = 'ChatMembershipError'
    this.status = status
  }
}

const MEMBERSHIP_UNAVAILABLE_STATUS = 503

const membershipFailureStatus = (
  result: ChatMembershipCheckResult,
  httpStatus?: number,
): number => {
  if (
    (httpStatus !== undefined && httpStatus >= 500) ||
    result.kind === 'unavailable' ||
    result.kind === 'misconfigured'
  ) {
    return MEMBERSHIP_UNAVAILABLE_STATUS
  }
  return 403
}

const isFinalMembershipVerdict = (
  result: ChatMembershipCheckResult,
): result is Extract<ChatMembershipCheckResult, { kind: 'member' | 'not_member' }> =>
  result.kind === 'member' || result.kind === 'not_member'

const describeUrlForLog = (rawUrl: string | undefined): string | undefined => {
  if (!rawUrl) {
    return undefined
  }

  try {
    const parsed = new URL(rawUrl)
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`
  } catch {
    return undefined
  }
}

const readErrorCode = (error: unknown): string | undefined => {
  if (typeof error !== 'object' || error === null) {
    return undefined
  }

  const directCode = (error as { code?: unknown }).code
  if (typeof directCode === 'string' || typeof directCode === 'number') {
    return String(directCode)
  }

  const cause = (error as { cause?: unknown }).cause
  if (typeof cause !== 'object' || cause === null) {
    return undefined
  }

  const causeCode = (cause as { code?: unknown }).code
  if (typeof causeCode === 'string' || typeof causeCode === 'number') {
    return String(causeCode)
  }

  return undefined
}

const isTelegramGetChatMemberResponse = (
  value: unknown,
): value is TelegramGetChatMemberResponse =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  typeof (value as { ok?: unknown }).ok === 'boolean'

export const isDemoMembershipBypassEnabled = (): boolean => false

const membershipErrorMessage = (result: ChatMembershipCheckResult): string => {
  if (result.kind === 'member') {
    return 'Failed to verify chat membership'
  }
  return result.message
}

const logMembershipFailure = (
  context: Record<string, unknown>,
  payload?: TelegramGetChatMemberResponse,
): void => {
  console.error('[telegram membership]', {
    ...context,
    telegramDescription: payload?.description,
    telegramErrorCode: payload?.error_code,
  })
}

const readTelegramPayload = async (response: Response): Promise<TelegramGetChatMemberResponse> => {
  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    logMembershipFailure({ httpStatus: response.status, reason: 'invalid_json' })
    throw new ChatMembershipError('Failed to verify chat membership', MEMBERSHIP_UNAVAILABLE_STATUS)
  }

  if (!isTelegramGetChatMemberResponse(payload)) {
    logMembershipFailure({ httpStatus: response.status, reason: 'invalid_payload' })
    throw new ChatMembershipError('Failed to verify chat membership', MEMBERSHIP_UNAVAILABLE_STATUS)
  }

  return payload
}

export const verifyChatMembership = async (
  botToken: string,
  chatId: string,
  userId: number,
  apiBaseUrl = getTelegramApiBaseUrl(),
): Promise<void> => {
  if (isDevMembershipBypassEnabled() || isDemoMembershipBypassEnabled()) {
    return
  }

  const normalizedChatId = chatId.trim()
  const cacheKey = `${normalizedChatId}:${userId}`
  const cached = membershipCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    if (!cached.ok) {
      throw new ChatMembershipError('User is not a chat member')
    }
    return
  }

  const url = new URL(`${apiBaseUrl}/bot${botToken}/getChatMember`)
  const apiBaseUrlForLog = describeUrlForLog(apiBaseUrl)
  let response: Response
  try {
    response = await telegramFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: normalizedChatId, user_id: userId }),
    })
  } catch (error) {
    logMembershipFailure({
      chatId: normalizedChatId,
      userId,
      apiBaseUrl: apiBaseUrlForLog,
      proxyUrl: describeUrlForLog(getTelegramHttpsProxy()),
      reason: 'fetch_failed',
      errorCode: readErrorCode(error),
    })
    throw new ChatMembershipError('Failed to verify chat membership', MEMBERSHIP_UNAVAILABLE_STATUS)
  }

  const payload = await readTelegramPayload(response)

  if (!response.ok) {
    logMembershipFailure(
      { chatId: normalizedChatId, userId, apiBaseUrl: apiBaseUrlForLog, httpStatus: response.status },
      payload,
    )
    const result = resolveChatMembershipResult(payload)
    throw new ChatMembershipError(
      membershipErrorMessage(result),
      membershipFailureStatus(result, response.status),
    )
  }

  const result = resolveChatMembershipResult(payload)
  if (isFinalMembershipVerdict(result)) {
    membershipCache.set(cacheKey, {
      ok: result.kind === 'member',
      expiresAt: Date.now() + getCacheTtlMs(),
    })
  }

  if (result.kind !== 'member') {
    // Не-участник обычно логируется молча; неизвестный Telegram id — отдельный
    // признак, по нему отличают «человек не в чате» от «бот сломался».
    if (result.kind === 'not_member' && result.reason === 'unknown_participant') {
      logMembershipFailure(
        {
          chatId: normalizedChatId,
          userId,
          apiBaseUrl: apiBaseUrlForLog,
          reason: 'unknown_participant',
        },
        payload,
      )
    }
    if (result.kind === 'misconfigured' || result.kind === 'unavailable') {
      logMembershipFailure(
        { chatId: normalizedChatId, userId, apiBaseUrl: apiBaseUrlForLog },
        payload,
      )
    }
    throw new ChatMembershipError(result.message, membershipFailureStatus(result))
  }
}

export const clearMembershipCacheForTests = (): void => {
  membershipCache.clear()
}
