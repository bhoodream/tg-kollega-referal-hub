import type { APIRoute } from 'astro'
import { jsonResponse } from '../../../lib/apiAuth'
import { withAuth } from '../../../lib/apiRouteHelpers'
import { getMemberDonationTotals } from '../../../lib/supportDonationStore'

export const GET: APIRoute = withAuth(async (_context, session) => {
  const totals = await getMemberDonationTotals(session.member.id)
  return jsonResponse(totals)
})
