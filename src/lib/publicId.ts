import { query } from './db'
import { createPublicId, withPublicIdOnCreate } from './publicIdGeneration'

export { createPublicId, withPublicIdOnCreate }

export const PUBLIC_ID_COLLECTIONS = [
  'tr_members',
  'tr_opportunities',
  'tr_profiles',
  'tr_referral_requests',
  'tr_referral_feedback',
] as const

export type PublicIdCollection = (typeof PUBLIC_ID_COLLECTIONS)[number]

export const isPublicIdCollection = (collection: string): collection is PublicIdCollection =>
  (PUBLIC_ID_COLLECTIONS as readonly string[]).includes(collection)

export const resolveInternalId = async (
  collection: PublicIdCollection,
  publicId: string,
): Promise<string | null> => {
  if (!isPublicIdCollection(collection)) {
    throw new Error(`Unknown collection: ${collection}`)
  }

  const rows = await query<{ id: string | number }>(
    // public_id — uuid-колонка: сравнение с $1::text даёт 42883 (uuid = text);
    // нетипизированный $1 Postgres выводит как uuid из контекста колонки.
    `SELECT id FROM ${collection} WHERE public_id = $1 LIMIT 1`,
    [publicId],
  )

  const id = rows[0]?.id
  return id == null ? null : String(id)
}

export const resolveInternalIdOrThrow = async (
  collection: PublicIdCollection,
  publicId: string,
): Promise<string> => {
  const internalId = await resolveInternalId(collection, publicId)
  if (!internalId) {
    throw new Error('Not found')
  }
  return internalId
}
