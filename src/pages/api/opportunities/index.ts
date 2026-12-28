import type { APIRoute } from 'astro'
import { errorResponse, jsonResponse } from '../../../lib/apiAuth'
import {
  serializeOpportunityResponse,
  serializePaginatedOpportunities,
} from '../../../lib/apiSerialize'
import { withAuth, withMutationAuth } from '../../../lib/apiRouteHelpers'
import { parseListPageParams } from '../../../lib/listPagination'
import { isUuid } from '../../../lib/publicIdGeneration'
import { readMatchingProfileInput } from '../../../lib/matchingProfile'
import {
  createOpportunity,
  deleteOpportunity,
  listOpportunities,
  updateOpportunity,
} from '../../../lib/opportunityService'
import { getOpportunityForViewer } from '../../../lib/opportunityDetailService'
import { listLatestRequestStatusByOpportunityForCandidate } from '../../../lib/referralService'

export const GET: APIRoute = withAuth(async (context, session) => {
  // A missing id lists opportunities. A present blank id is a bad request.
  if (context.url.searchParams.has('id')) {
    const opportunityId = context.url.searchParams.get('id')?.trim() ?? ''
    if (!opportunityId) {
      return errorResponse('id is required')
    }
    if (!isUuid(opportunityId)) {
      return errorResponse('id must be a uuid', 400)
    }

    const item = await getOpportunityForViewer(session.member, session.profile, opportunityId)
    if (!item) {
      return errorResponse('Not found', 404)
    }

    const serialized = serializeOpportunityResponse(item)
    return jsonResponse({
      item: {
        ...serialized,
        isOwner: item.isOwner,
        matchScore: item.matchScore,
        matchedFields: item.matchedFields,
        matchedSkillIds: item.matchedSkillIds,
        myRequestStatus: item.myRequestStatus,
      },
    })
  }

  const mine = context.url.searchParams.get('mine') === 'true'
  const match = context.url.searchParams.get('match') === 'true'
  const pagination = parseListPageParams(context.url.searchParams)

  const matchProfile =
    match && session.profile ? readMatchingProfileInput(session.profile) : undefined

  const result = await listOpportunities({
    referrerId: mine ? session.member.id : undefined,
    excludeReferrerId: mine ? undefined : session.member.id,
    status: mine ? undefined : 'published',
    matchProfile,
    page: pagination.page,
    pageSize: pagination.pageSize,
  })

  if (mine) {
    return jsonResponse(serializePaginatedOpportunities(result))
  }

  const requestStatuses = await listLatestRequestStatusByOpportunityForCandidate(session.member.id)

  return jsonResponse({
    ...serializePaginatedOpportunities(result),
    items: result.items
      .filter((item) => item.status === 'published')
      .map((item) => {
        const serialized = serializeOpportunityResponse(item)
        return {
          ...serialized,
          myRequestStatus: requestStatuses[item.public_id ?? item.id] ?? null,
        }
      }),
  })
})

export const POST: APIRoute = withMutationAuth(async (context, session) => {
  const body = (await context.request.json()) as {
    companyId?: string
    roleId?: string | null
    gradeId?: string | null
    locationId?: string | null
    workFormatId?: string | null
    skillIds?: string[]
    title?: string
    referralBonus?: string | null
    interviewNotes?: string | null
    vacancyUrl?: string | null
    status?: 'draft' | 'published' | 'archived'
  }

  if (!body.companyId || !body.title?.trim()) {
    return errorResponse('companyId and title are required')
  }

  const item = await createOpportunity(session.member, {
    companyId: body.companyId,
    roleId: body.roleId,
    gradeId: body.gradeId,
    locationId: body.locationId,
    workFormatId: body.workFormatId,
    skillIds: body.skillIds,
    title: body.title,
    referralBonus: body.referralBonus,
    interviewNotes: body.interviewNotes,
    vacancyUrl: body.vacancyUrl,
    status: body.status,
  })

  return jsonResponse({ item: serializeOpportunityResponse(item) }, 201)
})

export const PATCH: APIRoute = withMutationAuth(async (context, session) => {
  const id = context.url.searchParams.get('id')?.trim()
  if (!id) {
    return errorResponse('id is required')
  }
  if (!isUuid(id)) {
    return errorResponse('id must be a uuid', 400)
  }

  const body = (await context.request.json()) as Record<string, unknown>
  const item = await updateOpportunity(session.member, id, {
    companyId: body.companyId as string | undefined,
    roleId: body.roleId as string | null | undefined,
    gradeId: body.gradeId as string | null | undefined,
    locationId: body.locationId as string | null | undefined,
    workFormatId: body.workFormatId as string | null | undefined,
    skillIds: body.skillIds as string[] | undefined,
    title: body.title as string | undefined,
    referralBonus: body.referralBonus as string | null | undefined,
    interviewNotes: body.interviewNotes as string | null | undefined,
    vacancyUrl: body.vacancyUrl as string | null | undefined,
    status: body.status as 'draft' | 'published' | 'archived' | undefined,
  })

  return jsonResponse({ item: serializeOpportunityResponse(item) })
})

export const DELETE: APIRoute = withMutationAuth(async (context, session) => {
  const id = context.url.searchParams.get('id')?.trim()
  if (!id) {
    return errorResponse('id is required')
  }
  if (!isUuid(id)) {
    return errorResponse('id must be a uuid', 400)
  }

  await deleteOpportunity(session.member, id)
  return jsonResponse({ ok: true })
})
