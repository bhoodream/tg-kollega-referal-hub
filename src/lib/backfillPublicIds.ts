import { createPublicId } from './publicIdGeneration.ts'
import type { PublicIdCollection } from './publicId.ts'
import type { DbRow } from './db'

export const PUBLIC_ID_BACKFILL_COLLECTIONS: PublicIdCollection[] = [
  'tr_members',
  'tr_opportunities',
  'tr_profiles',
  'tr_referral_requests',
  'tr_referral_feedback',
]

export const backfillPublicIds = async (
  client: { query: <R extends DbRow = DbRow>(text: string, params?: unknown[]) => Promise<R[]> },
  options?: { log?: (message: string) => void },
): Promise<number> => {
  let updated = 0

  for (const collection of PUBLIC_ID_BACKFILL_COLLECTIONS) {
    const items = await client.query<{ id: number }>(
      `SELECT id FROM ${collection} WHERE public_id IS NULL`,
    )
    let collectionUpdated = 0

    for (const item of items) {
      // AND public_id IS NULL: Postgres re-checks the condition at write time,
      // so a row filled by a concurrent backfill returns no rows and is not counted.
      const updatedRows = await client.query<{ id: number }>(
        `UPDATE ${collection} SET public_id = $1 WHERE id = $2 AND public_id IS NULL RETURNING id`,
        [createPublicId(), item.id],
      )
      collectionUpdated += updatedRows.length
    }

    if (collectionUpdated > 0) {
      options?.log?.(`Backfilled public_id for ${collectionUpdated} rows in ${collection}`)
    }
    updated += collectionUpdated
  }

  return updated
}
