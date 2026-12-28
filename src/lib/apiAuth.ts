import { resolveDevAuthUserFromRequest } from '@revolyutsiya/toolkit'
import { query } from './db'
import { upsertMemberByTelegramId, ensureMemberBothRole } from './memberService'
import { getProfileForMember } from './profileService'
import type { TrMember, TrProfile } from './types'
import { PolicyViolationError } from './hubPolicies'
import { RateLimitError } from './rateLimit'
import { INIT_DATA_HEADER, INIT_DATA_QUERY_PARAM } from './constants'

export type AuthenticatedContext = {
  member: TrMember
  profile: TrProfile | null
  initData: string
  photoUrl?: string | null
}

export class ApiAuthError extends Error {
  readonly status: number

  constructor(message: string, status = 401) {
    super(message)
    this.name = 'ApiAuthError'
    this.status = status
  }
}

const readInitData = (context: import('astro').APIContext): string => {
  const fromHeader = context.request.headers.get(INIT_DATA_HEADER) ?? ''
  if (fromHeader) {
    return fromHeader
  }

  return new URL(context.request.url).searchParams.get(INIT_DATA_QUERY_PARAM) ?? ''
}

const loadProfile = (memberId: string): Promise<TrProfile | null> =>
  getProfileForMember(memberId)

export const authenticateRequest = async (
  context: import('astro').APIContext,
  initDataOverride?: string,
): Promise<AuthenticatedContext> => {
  const initData = (initDataOverride ?? readInitData(context)).trim()
  if (!initData) {
    const stub = resolveDevAuthUserFromRequest(context.request, {
      isDev: import.meta.env.DEV,
      isProd: import.meta.env.PROD,
    })
    if (stub) {
      return {
        member: {
          id: stub.id,
          telegram_id: 0,
          display_name: stub.name || stub.id,
          role: 'both',
          is_active: true,
        },
        profile: null,
        initData: 'dev-stub',
        photoUrl: null,
      }
    }
    throw new ApiAuthError('Missing Telegram initData', 401)
  }

  const { getTelegramConfig } = await import('./telegramConfig')
  const { validateTelegramInitData, formatDisplayName, TelegramInitDataError } =
    await import('./validateTelegramInitData')
  const { verifyChatMembership, ChatMembershipError } = await import('./verifyChatMembership')

  const { botToken, chatId, apiBaseUrl } = getTelegramConfig()

  try {
    const parsed = await validateTelegramInitData(initData, botToken, 86_400)
    await verifyChatMembership(botToken, chatId, parsed.user.id, apiBaseUrl)

    const member = await ensureMemberBothRole(
      await upsertMemberByTelegramId({
        telegramId: parsed.user.id,
        displayName: formatDisplayName(parsed.user),
        username: parsed.user.username,
        photoUrl: parsed.user.photo_url ?? null,
      }),
    )

    if (!member.is_active) {
      throw new ApiAuthError('Member is inactive', 403)
    }

    const profile = await loadProfile(member.id)
    return {
      member,
      profile,
      initData,
      photoUrl: member.photo_url ?? null,
    }
  } catch (error) {
    if (error instanceof ApiAuthError) {
      throw error
    }
    if (
      error instanceof TelegramInitDataError ||
      (error instanceof Error && error.name === 'TelegramInitDataError')
    ) {
      throw new ApiAuthError(error.message, 403)
    }
    if (error instanceof ChatMembershipError) {
      throw new ApiAuthError(error.message, error.status)
    }
    throw error
  }
}

const DATABASE_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET'])

const isDatabaseUnavailableError = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false
  }
  const code = (error as { code?: unknown }).code
  if (typeof code === 'string' && DATABASE_UNAVAILABLE_CODES.has(code)) {
    return true
  }
  const message = (error as { message?: unknown }).message
  return typeof message === 'string' && message.includes('connect ECONNREFUSED')
}

const normalizeMemberRow = (row: TrMember | undefined): TrMember => {
  if (!row) {
    throw new Error('Not found')
  }
  return { ...row, id: String(row.id), telegram_id: Number(row.telegram_id) }
}

const updateRecord = async (
  collection: string,
  id: string,
  data: Record<string, unknown>,
): Promise<TrMember> => {
  if (collection !== 'tr_members') {
    throw new Error('Not found')
  }
  const columns = Object.keys(data)
  if (columns.length === 0) {
    return normalizeMemberRow(
      (await query<TrMember>('SELECT * FROM tr_members WHERE id = $1', [id]))[0],
    )
  }
  const setSql = columns.map((column, index) => `${column} = $${index + 1}`).join(', ')
  const rows = await query<TrMember>(
    `UPDATE tr_members SET ${setSql} WHERE id = $${columns.length + 1} RETURNING *`,
    [...Object.values(data), id],
  )
  return normalizeMemberRow(rows[0])
}

export const jsonResponse = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

export const errorResponse = (message: string, status = 400): Response =>
  jsonResponse({ error: message }, status)

export const handleApiError = (error: unknown): Response => {
  if (error instanceof ApiAuthError) {
    return errorResponse(error.message, error.status)
  }
  if (error instanceof RateLimitError) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(error.retryAfterSec),
      },
    })
  }
  if (error instanceof PolicyViolationError) {
    return errorResponse(error.message, error.statusCode)
  }
  if (error instanceof Error && /not found$/i.test(error.message)) {
    return errorResponse(error.message, 404)
  }
  if (error instanceof Error && error.message === 'Forbidden') {
    return errorResponse(error.message, 403)
  }
  if (isDatabaseUnavailableError(error)) {
    console.error(error)
    return errorResponse('Database is unavailable', 503)
  }
  console.error(error)
  return errorResponse('Internal server error', 500)
}

export { updateRecord }
