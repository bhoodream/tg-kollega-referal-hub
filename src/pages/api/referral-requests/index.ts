import type { APIRoute } from 'astro'
import { errorResponse, jsonResponse } from '../../../lib/apiAuth'
import {
  serializePaginatedRequests,
  serializeReferralRequestResponse,
  serializeRequestList,
} from '../../../lib/apiSerialize'
import { withAuth, withMutationAuth } from '../../../lib/apiRouteHelpers'
import { parseListPageParams } from '../../../lib/listPagination'
import { isUuid } from '../../../lib/publicIdGeneration'
import {
  createReferralRequest,
  getReferralRequestForMember,
  listAllReferralRequests,
  listReferralRequests,
  updateReferralRequestStatus,
} from '../../../lib/referralService'
import type { ReferralRequestStatus } from '../../../lib/types'

export const GET: APIRoute = withAuth(async (context, session) => {
  if (context.url.searchParams.has('id')) {
    const requestId = context.url.searchParams.get('id')?.trim() ?? ''
    if (!requestId) {
      return errorResponse('id is required')
    }
    if (!isUuid(requestId)) {
      return errorResponse('id must be a uuid', 400)
    }

    const found = await getReferralRequestForMember(session.member, requestId)
    if (!found) {
      return errorResponse('Not found', 404)
    }

    return jsonResponse({
      item: serializeReferralRequestResponse(found.item),
      direction: found.direction,
    })
  }

  if (context.url.searchParams.get('all') === 'true') {
    const data = await listAllReferralRequests(session.member)
    return jsonResponse({
      incoming: serializeRequestList(data.incoming),
      outgoing: serializeRequestList(data.outgoing),
    })
  }

  const outgoing = parseListPageParams(context.url.searchParams, 'outgoing')
  const incoming = parseListPageParams(context.url.searchParams, 'incoming')

  const data = await listReferralRequests(session.member, {
    outgoingPage: outgoing.page,
    outgoingPageSize: outgoing.pageSize,
    incomingPage: incoming.page,
    incomingPageSize: incoming.pageSize,
  })
  return jsonResponse({
    outgoing: serializePaginatedRequests(data.outgoing),
    incoming: serializePaginatedRequests(data.incoming),
  })
})

export const POST: APIRoute = withMutationAuth(async (context, session) => {
  const body = (await context.request.json()) as {
    opportunityId?: string
    message?: string
  }

  if (!body.opportunityId) {
    return errorResponse('opportunityId is required')
  }

  const opportunityId = String(body.opportunityId).trim()
  if (!isUuid(opportunityId)) {
    return errorResponse('opportunityId must be a uuid', 400)
  }

  const item = await createReferralRequest(
    session.member,
    opportunityId,
    body.message,
  )
  return jsonResponse({ item: serializeReferralRequestResponse(item) }, 201)
})

export const PATCH: APIRoute = withMutationAuth(async (context, session) => {
  const body = (await context.request.json()) as {
    id?: string
    status?: ReferralRequestStatus
  }

  if (!body.id || !body.status) {
    return errorResponse('id and status are required')
  }

  const requestId = String(body.id).trim()
  if (!isUuid(requestId)) {
    return errorResponse('id must be a uuid', 400)
  }

  const item = await updateReferralRequestStatus(
    session.member,
    requestId,
    body.status,
  )
  return jsonResponse({ item: serializeReferralRequestResponse(item) })
})
