import type { APIRoute } from 'astro'
import { errorResponse, jsonResponse, updateRecord } from '../../../lib/apiAuth'
import { serializeMemberResponse } from '../../../lib/apiSerialize'
import { withMutationAuth } from '../../../lib/apiRouteHelpers'
import type { MemberRole, TrMember } from '../../../lib/types'

const ALLOWED_ROLES = new Set<MemberRole>(['referrer', 'candidate', 'both'])

export const PATCH: APIRoute = withMutationAuth(async (context, session) => {
  const body = (await context.request.json()) as { role?: MemberRole }

  if (!body.role || !ALLOWED_ROLES.has(body.role)) {
    return errorResponse('Invalid role')
  }

  if (!session.member.is_active) {
    return errorResponse('Member is inactive', 403)
  }

  const member = (await updateRecord('tr_members', session.member.id, {
    role: body.role,
    ...(body.role !== session.member.role
      ? { role_changed_at: new Date().toISOString() }
      : {}),
  })) as TrMember

  return jsonResponse({ member: serializeMemberResponse(member) })
})
