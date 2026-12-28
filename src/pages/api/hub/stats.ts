import type { APIRoute } from 'astro'
import { jsonResponse } from '../../../lib/apiAuth'
import { withAuth } from '../../../lib/apiRouteHelpers'
import { buildHubParticipantStats } from '../../../lib/hubParticipantStats'

export const GET: APIRoute = withAuth(async (_context, session) => {
  const stats = await buildHubParticipantStats(session.member.id)
  return jsonResponse(stats)
})
