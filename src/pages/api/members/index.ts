import type { APIRoute } from 'astro'
import { errorResponse, jsonResponse } from '../../../lib/apiAuth'
import { serializePaginatedMemberDirectory, serializeMemberDetailEntry } from '../../../lib/serializeMemberDirectory'
import { withAuth } from '../../../lib/apiRouteHelpers'
import { parseListPageParams } from '../../../lib/listPagination'
import { isUuid } from '../../../lib/publicIdGeneration'
import {
  getMemberDetailEntry,
  listMembersDirectory,
} from '../../../lib/membersDirectoryService'

export const GET: APIRoute = withAuth(async (context, session) => {
  // A missing id lists the directory. A present blank id is a bad request.
  if (context.url.searchParams.has('id')) {
    const memberId = context.url.searchParams.get('id')?.trim() ?? ''
    if (!memberId) {
      return errorResponse('id is required')
    }
    if (!isUuid(memberId)) {
      return errorResponse('id must be a uuid', 400)
    }

    const entry = await getMemberDetailEntry(memberId, session.member, session.profile)
    if (!entry) {
      return errorResponse('Not found', 404)
    }

    return jsonResponse({ item: serializeMemberDetailEntry(entry) })
  }

  const pagination = parseListPageParams(context.url.searchParams)
  const result = await listMembersDirectory({
    page: pagination.page,
    pageSize: pagination.pageSize,
  })

  return jsonResponse(serializePaginatedMemberDirectory(result))
})
