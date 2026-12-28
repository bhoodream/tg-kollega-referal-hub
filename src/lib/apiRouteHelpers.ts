import type { APIContext } from 'astro'
import {
  authenticateRequest,
  type AuthenticatedContext,
  errorResponse,
  handleApiError,
} from './apiAuth'
import { assertHubWritable } from './hubWritable'
import { assertRateLimit, type RateLimitBucket } from './rateLimit'

type ApiHandler = (
  context: APIContext,
  session: AuthenticatedContext,
) => Promise<Response> | Response

export const withRateLimitedAuth = (
  bucket: RateLimitBucket,
  handler: ApiHandler,
) => {
  return async (context: APIContext): Promise<Response> => {
    try {
      const session = await authenticateRequest(context)
      assertRateLimit(session.member.telegram_id, bucket)
      if (bucket !== 'read') {
        assertHubWritable()
      }
      return await handler(context, session)
    } catch (error) {
      return handleApiError(error)
    }
  }
}

export const withAuth = (handler: ApiHandler) =>
  withRateLimitedAuth('read', handler)

export const withMutationAuth = (handler: ApiHandler) =>
  withRateLimitedAuth('mutation', handler)

export { errorResponse }
