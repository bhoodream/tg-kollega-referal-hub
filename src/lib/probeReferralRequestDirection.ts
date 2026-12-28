import type { ReferralRequestDirection } from './fetchReferralRequests'

export type ReferralRequestDirectionLookup = (
  id: string,
) => Promise<{ direction: ReferralRequestDirection } | null>

/** Resolves incoming/outgoing for a request deep-link; null means root fallback. */
export const probeReferralRequestDirection = async (
  id: string,
  lookup: ReferralRequestDirectionLookup,
): Promise<ReferralRequestDirection | null> => {
  const found = await lookup(id)
  return found?.direction ?? null
}
