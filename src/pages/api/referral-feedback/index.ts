import type { APIRoute } from 'astro'
import { errorResponse, jsonResponse } from '../../../lib/apiAuth'
import {
  serializePaginatedFeedback,
  serializeReferralFeedbackResponse,
  serializeRequestList,
} from '../../../lib/apiSerialize'
import { withAuth, withMutationAuth } from '../../../lib/apiRouteHelpers'
import { parseListPageParams } from '../../../lib/listPagination'
import { isUuid } from '../../../lib/publicIdGeneration'
import {
  createReferralFeedback,
  deleteReferralFeedback,
  getReferralFeedback,
  listEligibleFeedbackRequests,
  listReferralFeedback,
  updateReferralFeedback,
} from '../../../lib/referralService'

export const GET: APIRoute = withAuth(async (context, session) => {
  // A missing id lists feedback. A present blank id is a bad request.
  if (context.url.searchParams.has('id')) {
    const feedbackId = context.url.searchParams.get('id')?.trim() ?? ''
    if (!feedbackId) {
      return errorResponse('id is required')
    }
    if (!isUuid(feedbackId)) {
      return errorResponse('id must be a uuid', 400)
    }

    const item = await getReferralFeedback(feedbackId)
    if (!item) {
      return errorResponse('Not found', 404)
    }

    return jsonResponse({ item: serializeReferralFeedbackResponse(item) })
  }

  if (context.url.searchParams.get('eligible') === 'true') {
    const eligible = await listEligibleFeedbackRequests(session.member)
    return jsonResponse({ eligible: serializeRequestList(eligible) })
  }

  const authored = parseListPageParams(context.url.searchParams, 'authored')
  const aboutMe = parseListPageParams(context.url.searchParams, 'aboutMe')

  const data = await listReferralFeedback(session.member, {
    authoredPage: authored.page,
    authoredPageSize: authored.pageSize,
    aboutMePage: aboutMe.page,
    aboutMePageSize: aboutMe.pageSize,
  })
  return jsonResponse({
    authored: serializePaginatedFeedback(data.authored),
    aboutMe: serializePaginatedFeedback(data.aboutMe),
  })
})

export const POST: APIRoute = withMutationAuth(async (context, session) => {
  const body = (await context.request.json()) as {
    requestId?: string
    rating?: number
    text?: string
    wouldRecommend?: boolean
  }

  if (!body.requestId) {
    return errorResponse('requestId is required')
  }

  const requestId = String(body.requestId).trim()
  if (!isUuid(requestId)) {
    return errorResponse('requestId must be a uuid', 400)
  }

  const item = await createReferralFeedback(session.member, requestId, {
    rating: body.rating ?? 0,
    text: body.text ?? '',
    wouldRecommend: Boolean(body.wouldRecommend),
  })

  return jsonResponse({ item: serializeReferralFeedbackResponse(item) }, 201)
})

export const PATCH: APIRoute = withMutationAuth(async (context, session) => {
  const id = context.url.searchParams.get('id')?.trim()
  if (!id) {
    return errorResponse('id is required')
  }
  if (!isUuid(id)) {
    return errorResponse('id must be a uuid', 400)
  }

  const body = (await context.request.json()) as {
    rating?: number
    text?: string
    wouldRecommend?: boolean
  }

  const item = await updateReferralFeedback(session.member, id, {
    rating: body.rating ?? 0,
    text: body.text ?? '',
    wouldRecommend: Boolean(body.wouldRecommend),
  })

  return jsonResponse({ item: serializeReferralFeedbackResponse(item) })
})

export const DELETE: APIRoute = withMutationAuth(async (context, session) => {
  const id = context.url.searchParams.get('id')?.trim()
  if (!id) {
    return errorResponse('id is required')
  }
  if (!isUuid(id)) {
    return errorResponse('id must be a uuid', 400)
  }

  await deleteReferralFeedback(session.member, id)
  return jsonResponse({ ok: true })
})
