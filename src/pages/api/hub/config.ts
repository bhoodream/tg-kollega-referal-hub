import type { APIRoute } from 'astro'
import { getHubPublicConfig } from '../../../lib/hubConfig'
import { jsonResponse } from '../../../lib/apiAuth'

export const GET: APIRoute = async () => jsonResponse(await getHubPublicConfig())
