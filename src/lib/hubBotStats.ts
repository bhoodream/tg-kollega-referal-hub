import { query, type DbRow } from './db'
export type HubBotStats = {
  members: number
  publishedOpportunities: number
  openRequests: number
  activeProfiles: number
}
export type MemberBotStats = {
  displayName: string
  outgoingByStatus: Record<string, number>
  incomingByStatus: Record<string, number>
  publishedOpportunities: number
  incomingNewOrSeen: number
}
type CountRow = DbRow & { count: number | string }
type StatusCountRow = DbRow & { status: string | null; count: number | string }
const toCount = (rows: CountRow[]): number => Number(rows[0]?.count ?? 0)
/** GROUP BY rows -> Record по статусам; NULL-статус группируется под 'unknown', как раньше. */
const countByStatus = (rows: StatusCountRow[]): Record<string, number> => {
  const result: Record<string, number> = {}
  for (const row of rows) {
    const status = row.status ?? 'unknown'
    result[status] = (result[status] ?? 0) + Number(row.count)
  }
  return result
}
export const loadHubBotStats = async (): Promise<HubBotStats> => {
  const [members, opportunities, openRequests, activeProfiles] = await Promise.all([
    query<CountRow>('SELECT COUNT(*) AS count FROM tr_members WHERE is_active = true'),
    query<CountRow>(
      "SELECT COUNT(*) AS count FROM tr_opportunities WHERE status = 'published'",
    ),
    query<CountRow>(
      "SELECT COUNT(*) AS count FROM tr_referral_requests WHERE status IN ('new', 'seen')",
    ),
    query<CountRow>(
      "SELECT COUNT(*) AS count FROM tr_profiles WHERE search_status IN ('active', 'passive', 'hiring')",
    ),
  ])
  return {
    members: toCount(members),
    publishedOpportunities: toCount(opportunities),
    openRequests: toCount(openRequests),
    activeProfiles: toCount(activeProfiles),
  }
}
export const buildHubBotStatsText = (stats: HubBotStats): string =>
  [
    'Сводка хаба:',
    `• Участники: ${stats.members}`,
    `• Published возможности: ${stats.publishedOpportunities}`,
    `• Открытые заявки (new/seen): ${stats.openRequests}`,
    `• Активные профили: ${stats.activeProfiles}`,
  ].join('\n')
export const loadMemberBotStats = async (
  telegramId: number,
): Promise<MemberBotStats | null> => {
  const members = await query<{ id: number | string; display_name: string | null }>(
    'SELECT id, display_name FROM tr_members WHERE telegram_id = $1 LIMIT 1',
    [Number(telegramId)],
  )
  const member = members[0]
  if (!member) {
    return null
  }
  const memberId = String(member.id)
  const [outgoing, incoming, published] = await Promise.all([
    query<StatusCountRow>(
      'SELECT status, COUNT(*)::int AS count FROM tr_referral_requests WHERE candidate = $1::int GROUP BY status',
      [memberId],
    ),
    query<StatusCountRow>(
      'SELECT r.status AS status, COUNT(*)::int AS count FROM tr_referral_requests r JOIN tr_opportunities o ON o.id = r.opportunity WHERE o.referrer = $1::int GROUP BY r.status',
      [memberId],
    ),
    query<CountRow>(
      "SELECT COUNT(*) AS count FROM tr_opportunities WHERE referrer = $1::int AND status = 'published'",
      [memberId],
    ),
  ])
  const incomingByStatus = countByStatus(incoming)
  return {
    displayName: member.display_name ?? 'Участник',
    outgoingByStatus: countByStatus(outgoing),
    incomingByStatus,
    publishedOpportunities: toCount(published),
    incomingNewOrSeen: (incomingByStatus.new ?? 0) + (incomingByStatus.seen ?? 0),
  }
}
export const buildMemberBotMyText = (stats: MemberBotStats, miniappUrl: string): string => {
  const formatStatuses = (byStatus: Record<string, number>): string => {
    const entries = Object.entries(byStatus)
    if (entries.length === 0) {
      return 'нет'
    }
    return entries.map(([status, count]) => `${status}:${count}`).join(', ')
  }
  return [
    `${stats.displayName}, ваша сводка:`,
    `• Исходящие заявки: ${formatStatuses(stats.outgoingByStatus)}`,
    `• Входящие заявки: ${formatStatuses(stats.incomingByStatus)}`,
    `• Мои published возможности: ${stats.publishedOpportunities}`,
    miniappUrl ? `Миниап: ${miniappUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}
export const buildMemberBotRefsText = (stats: MemberBotStats, miniappUrl: string): string =>
  [
    `Входящие запросы на реф (new+seen): ${stats.incomingNewOrSeen}`,
    miniappUrl ? `Открыть заявки: ${miniappUrl}` : 'Откройте вкладку «Заявки» в миниапе.',
  ].join('\n')
