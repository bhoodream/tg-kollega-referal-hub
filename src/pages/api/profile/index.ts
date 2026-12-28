import type { APIRoute } from 'astro'
import { errorResponse, jsonResponse } from '../../../lib/apiAuth'
import { serializeProfileResponse } from '../../../lib/apiSerialize'
import { withAuth, withMutationAuth, withRateLimitedAuth } from '../../../lib/apiRouteHelpers'
import { getProfileForMember, upsertProfile } from '../../../lib/profileService'
import { validateSearchStatus } from '../../../lib/validateSearchStatus'

export const GET: APIRoute = withAuth(async (_context, session) => {
  const profile = session.profile ?? (await getProfileForMember(session.member.id))
  return jsonResponse({
    profile: profile ? serializeProfileResponse(profile) : null,
  })
})

const upsertHandler: APIRoute = withMutationAuth(async (context, session) => {
  const body = (await context.request.json()) as {
    headline?: string
    companyId?: string | null
    roleId?: string | null
    gradeId?: string | null
    locationId?: string | null
    workFormatId?: string | null
    skillIds?: string[]
    experienceYears?: number | null
    cvUrl?: string | null
    profileUrl?: string | null
    isAnonymous?: boolean
    searchStatus?: unknown
  }

  if (!body.headline?.trim()) {
    return errorResponse('headline is required')
  }

  const searchStatus =
    body.searchStatus === undefined ? undefined : validateSearchStatus(body.searchStatus)

  const profile = await upsertProfile(session.member, {
    headline: body.headline,
    companyId: body.companyId,
    roleId: body.roleId,
    gradeId: body.gradeId,
    locationId: body.locationId,
    workFormatId: body.workFormatId,
    skillIds: body.skillIds,
    experienceYears: body.experienceYears,
    cvUrl: body.cvUrl,
    profileUrl: body.profileUrl,
    isAnonymous: body.isAnonymous,
    searchStatus,
  })

  return jsonResponse({ profile: serializeProfileResponse(profile) }, 201)
})

export const POST: APIRoute = upsertHandler

export const PATCH: APIRoute = upsertHandler
