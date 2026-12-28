import type { APIRoute } from 'astro'
import { authenticateRequest, errorResponse, handleApiError, jsonResponse } from '../../../lib/apiAuth'
import {
  serializeMemberResponse,
  serializeProfileResponse,
} from '../../../lib/apiSerialize'
import { assertRateLimit } from '../../../lib/rateLimit'

const readSessionInitData = async (request: Request): Promise<string | Response> => {
  let body: unknown
  try {
    body = await request.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse('Request body must be valid JSON')
    }
    throw error
  }

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse('initData is required')
  }

  const initData = (body as { initData?: unknown }).initData
  if (typeof initData !== 'string' || !initData.trim()) {
    return errorResponse('initData is required')
  }

  return initData
}

export const POST: APIRoute = async (context) => {
  try {
    const initDataOrError = await readSessionInitData(context.request)
    if (initDataOrError instanceof Response) {
      return initDataOrError
    }

    const session = await authenticateRequest(context, initDataOrError)
    assertRateLimit(session.member.telegram_id, 'mutation')
    return jsonResponse({
      member: serializeMemberResponse(session.member),
      profile: session.profile ? serializeProfileResponse(session.profile) : null,
      photoUrl: session.photoUrl ?? null,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

export const GET: APIRoute = async (context) => {
  try {
    const session = await authenticateRequest(context)
    assertRateLimit(session.member.telegram_id, 'read')
    return jsonResponse({
      member: serializeMemberResponse(session.member),
      profile: session.profile ? serializeProfileResponse(session.profile) : null,
      photoUrl: session.photoUrl ?? null,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
