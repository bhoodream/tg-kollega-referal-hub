import { query } from './db'

export const countPublishedOpportunitiesByReferrers = async (
  memberIds: string[],
): Promise<Map<string, number>> => {
  const counts = new Map(memberIds.map((memberId) => [memberId, 0]))

  if (memberIds.length === 0) {
    return counts
  }

  const rows = await query<{ referrer: number | null; count: string }>(
    `SELECT referrer, COUNT(*) AS count FROM tr_opportunities WHERE status = 'published' AND referrer = ANY($1::int[]) GROUP BY referrer`,
    [memberIds.map(Number)],
  )

  for (const row of rows) {
    const referrerId = row.referrer == null ? null : String(row.referrer)
    if (!referrerId || !counts.has(referrerId)) {
      continue
    }
    counts.set(referrerId, Number(row.count))
  }

  return counts
}
