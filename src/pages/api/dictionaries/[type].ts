import type { APIRoute } from 'astro'
import type { DictionaryType } from '../../../lib/types'
import { errorResponse, jsonResponse } from '../../../lib/apiAuth'
import { withAuth, withRateLimitedAuth } from '../../../lib/apiRouteHelpers'
import { createDictionaryItem, listDictionary } from '../../../lib/dictionaryService'

const DICTIONARY_TYPES = new Set<DictionaryType>([
  'companies',
  'skills',
  'grades',
  'roles',
  'locations',
  'workFormats',
])

const parseType = (raw: string | undefined): DictionaryType | null => {
  if (!raw || !DICTIONARY_TYPES.has(raw as DictionaryType)) {
    return null
  }
  return raw as DictionaryType
}

export const GET: APIRoute = withAuth(async (context) => {
  const type = parseType(context.params.type)
  if (!type) {
    return errorResponse('Invalid dictionary type', 404)
  }

  const search = context.url.searchParams.get('search') ?? undefined
  const items = await listDictionary(type, search)
  return jsonResponse({ items })
})

export const POST: APIRoute = withRateLimitedAuth('dictionary', async (context) => {
  const type = parseType(context.params.type)
  if (!type) {
    return errorResponse('Invalid dictionary type', 404)
  }

  const body = (await context.request.json()) as { name?: string }
  if (!body.name?.trim()) {
    return errorResponse('Name is required')
  }

  const item = await createDictionaryItem(type, body.name)
  return jsonResponse({ item }, 201)
})
