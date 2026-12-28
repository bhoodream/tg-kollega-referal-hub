export type TelegramGetChatMemberResponse = {
  ok: boolean
  result?: { status?: string; is_member?: unknown }
  description?: unknown
  error_code?: number
}

const ACTIVE_MEMBER_STATUSES = new Set(['creator', 'administrator', 'member'])
const INACTIVE_MEMBER_STATUSES = new Set(['left', 'kicked'])

const classifyMemberStatus = (
  result: { status?: string; is_member?: unknown } | undefined,
): ChatMembershipCheckResult | undefined => {
  const status = result?.status
  if (!status) {
    return undefined
  }

  if (ACTIVE_MEMBER_STATUSES.has(status)) {
    return { kind: 'member' }
  }

  if (status === 'restricted') {
    if (typeof result?.is_member !== 'boolean') {
      return { kind: 'unavailable', message: 'Failed to verify chat membership' }
    }
    return result.is_member
      ? { kind: 'member' }
      : { kind: 'not_member', message: 'User is not a chat member' }
  }

  if (INACTIVE_MEMBER_STATUSES.has(status)) {
    return { kind: 'not_member', message: 'User is not a chat member' }
  }

  return { kind: 'unavailable', message: 'Failed to verify chat membership' }
}

export type ChatMembershipCheckResult =
  | { kind: 'member' }
  // reason — отдельный лог-признак: 'unknown_participant' = Telegram не знает
  // этот id в этом боте (PARTICIPANT_ID_INVALID), это не сбой Telegram API.
  | { kind: 'not_member'; message: string; reason?: 'unknown_participant' }
  | { kind: 'misconfigured'; message: string }
  | { kind: 'unavailable'; message: string }

export const resolveChatMembershipResult = (
  payload: TelegramGetChatMemberResponse,
): ChatMembershipCheckResult => {
  if (payload.ok === true) {
    const classified = classifyMemberStatus(payload.result)
    if (classified) {
      return classified
    }
  }

  const description =
    typeof payload.description === 'string' ? payload.description.toLowerCase() : ''

  if (description.includes('chat not found')) {
    return {
      kind: 'misconfigured',
      message: 'Chat membership check misconfigured: chat not found',
    }
  }

  if (description.includes('bot is not a member') || description.includes('bot was kicked')) {
    return {
      kind: 'misconfigured',
      message: 'Chat membership check misconfigured: bot is not in the chat',
    }
  }

  if (description.includes('user not found')) {
    return { kind: 'not_member', message: 'User is not a chat member' }
  }

  // Telegram отвечает PARTICIPANT_ID_INVALID, когда id не встречался боту: для
  // клиента это «вы не участник», а не «попробуйте позже» (issue #11).
  if (description.includes('participant_id_invalid')) {
    return {
      kind: 'not_member',
      message: 'User is not a chat member',
      reason: 'unknown_participant',
    }
  }

  return { kind: 'unavailable', message: 'Failed to verify chat membership' }
}
