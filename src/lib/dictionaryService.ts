import type { DictionaryType } from './types'
import { DICTIONARY_COLLECTION, CREATABLE_DICTIONARIES } from './constants'
import { query } from './db'
import { getHubConfig } from './hubConfig'
import { validateDictionaryName } from './inputValidation'
import { PolicyViolationError } from './hubPolicies'
import { assertDictionaryCreateQuota } from './quotaService'
import { normalizeName, slugify } from './utils'
import type { DictionaryItem } from './types'

type DictionaryRow = {
  id: number
  name: string
  slug: string | null
  status: string | null
  sort: number | null
}

type DictionaryNameRow = {
  id: number
  name: string
}

const readDictionaryRow = (row: DictionaryRow): DictionaryItem => ({
  id: String(row.id),
  name: row.name,
  slug: row.slug,
  status: row.status,
  sort: row.sort,
})

export const isCreatableDictionary = (type: DictionaryType): boolean =>
  CREATABLE_DICTIONARIES.has(type)

export const listDictionary = async (type: DictionaryType, search?: string) => {
  const table = DICTIONARY_COLLECTION[type]
  const term = search?.trim()
  const where = term
    ? `WHERE name ILIKE '%' || $1 || '%'`
    : `WHERE status = 'published'`
  const params = term ? [term] : []

  const rows = await query<DictionaryRow>(
    `SELECT id, name, slug, status, sort FROM ${table} ${where} ORDER BY sort, name LIMIT 100`,
    params,
  )
  return rows.map(readDictionaryRow)
}

export const createDictionaryItem = async (type: DictionaryType, name: string) => {
  if (!getHubConfig().features.dictionaryCreate) {
    throw new PolicyViolationError('Dictionary creation is disabled for this hub')
  }

  if (!isCreatableDictionary(type)) {
    throw new PolicyViolationError('Dictionary is read-only')
  }

  const normalized = validateDictionaryName(normalizeName(name))
  if (!normalized) {
    throw new PolicyViolationError('Name is required')
  }

  await assertDictionaryCreateQuota()

  const table = DICTIONARY_COLLECTION[type]
  const existing = await query<DictionaryNameRow>(
    `SELECT id, name FROM ${table} WHERE name ILIKE '%' || $1 || '%' LIMIT 5`,
    [normalized],
  )

  const duplicate = existing.find(
    (item) => item.name.toLowerCase() === normalized.toLowerCase(),
  )
  if (duplicate) {
    return { id: String(duplicate.id), name: duplicate.name }
  }

  const rows = await query<DictionaryRow>(
    `INSERT INTO ${table} (name, slug, status) VALUES ($1, $2, 'published') RETURNING id, name, slug, status, sort`,
    [normalized, slugify(normalized)],
  )
  return readDictionaryRow(rows[0]!)
}
