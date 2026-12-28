import type { DbRow } from './db'

export const DEMO_TELEGRAM_ID_MIN = 900000001
export const DEMO_TELEGRAM_ID_MAX = 900000099

export const isDemoTelegramId = (telegramId: string | number): boolean => {
  const value = Number(telegramId)
  return (
    Number.isFinite(value) &&
    value >= DEMO_TELEGRAM_ID_MIN &&
    value <= DEMO_TELEGRAM_ID_MAX
  )
}

export type PurgeDemoHubClient = {
  query: <R extends DbRow = DbRow>(text: string, params?: unknown[]) => Promise<R[]>
}

export type PurgeDemoHubResult = {
  dryRun: boolean
  donationsOnly: boolean
  members: number
  profiles: number
  opportunities: number
  requests: number
  feedback: number
  donations: number
}

const deleteIds = async (client: PurgeDemoHubClient, table: string, ids: number[]) => {
  if (ids.length === 0) {
    return
  }
  await client.query(`DELETE FROM ${table} WHERE id = ANY($1)`, [ids])
}

export const purgeDemoHubData = async (
  client: PurgeDemoHubClient,
  {
    dryRun = true,
    donationsOnly = false,
  }: { dryRun?: boolean; donationsOnly?: boolean } = {},
): Promise<PurgeDemoHubResult> => {
  const result: PurgeDemoHubResult = {
    dryRun,
    donationsOnly,
    members: 0,
    profiles: 0,
    opportunities: 0,
    requests: 0,
    feedback: 0,
    donations: 0,
  }

  const members = await client.query<{ id: number; telegram_id: string | number }>(
    'SELECT id, telegram_id FROM tr_members',
  )
  const demoMembers = members.filter((member) => isDemoTelegramId(member.telegram_id))
  const demoMemberIds = new Set(demoMembers.map((member) => String(member.id)))
  result.members = demoMembers.length

  const donations = await client.query<{ id: number; member: number }>(
    'SELECT id, member FROM tr_support_donations',
  )
  const demoDonations = donations.filter((row) => demoMemberIds.has(String(row.member)))
  result.donations = demoDonations.length

  if (donationsOnly) {
    if (!dryRun) {
      await deleteIds(
        client,
        'tr_support_donations',
        demoDonations.map((row) => row.id),
      )
    }
    return result
  }

  const opportunities = await client.query<{ id: number; referrer: number }>(
    'SELECT id, referrer FROM tr_opportunities',
  )
  const demoOpportunities = opportunities.filter((row) =>
    demoMemberIds.has(String(row.referrer)),
  )
  result.opportunities = demoOpportunities.length
  const demoOpportunityIds = new Set(demoOpportunities.map((row) => String(row.id)))

  const requests = await client.query<{
    id: number
    opportunity: number
    candidate: number
  }>('SELECT id, opportunity, candidate FROM tr_referral_requests')
  const demoRequests = requests.filter(
    (row) =>
      demoOpportunityIds.has(String(row.opportunity)) ||
      demoMemberIds.has(String(row.candidate)),
  )
  result.requests = demoRequests.length
  const demoRequestIds = new Set(demoRequests.map((row) => String(row.id)))

  const feedback = await client.query<{ id: number; request: number }>(
    'SELECT id, request FROM tr_referral_feedback',
  )
  const demoFeedback = feedback.filter((row) => demoRequestIds.has(String(row.request)))
  result.feedback = demoFeedback.length

  const profiles = await client.query<{ id: number; member: number }>(
    'SELECT id, member FROM tr_profiles',
  )
  const demoProfiles = profiles.filter((row) => demoMemberIds.has(String(row.member)))
  result.profiles = demoProfiles.length

  if (dryRun) {
    return result
  }

  await deleteIds(
    client,
    'tr_referral_feedback',
    demoFeedback.map((row) => row.id),
  )
  await deleteIds(
    client,
    'tr_referral_requests',
    demoRequests.map((row) => row.id),
  )
  await deleteIds(
    client,
    'tr_opportunities',
    demoOpportunities.map((row) => row.id),
  )
  await deleteIds(
    client,
    'tr_support_donations',
    demoDonations.map((row) => row.id),
  )
  await deleteIds(
    client,
    'tr_profiles',
    demoProfiles.map((row) => row.id),
  )
  await deleteIds(
    client,
    'tr_members',
    demoMembers.map((row) => row.id),
  )

  return result
}
