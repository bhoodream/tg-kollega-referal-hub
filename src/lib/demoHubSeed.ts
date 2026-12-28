import { query, resolveDbConnection, transaction } from './db'
import type { DbRow, Transaction } from './db'
import type {
  DemoFeedbackSeed,
  DemoHubManifest,
  DemoMemberSeed,
  DemoOpportunitySeed,
  DemoProfilePatchSeed,
  DemoProfileSeed,
  DemoRequestSeed,
} from './seeds/demo-hub-manifest'
import { backfillPublicIds } from './backfillPublicIds.ts'
import { createPublicId, withPublicIdOnCreate } from './publicIdGeneration.ts'

type DictionaryRow = { id: number; name: string; slug?: string | null }
type PublicIdRow = { id: number; public_id?: string | null }
type MemberRow = {
  id: number
  telegram_id: string | number
  display_name: string
  role: string
  public_id?: string | null
}
type OpportunityRow = { id: number; title: string; referrer: number; public_id?: string | null }
type ProfileRow = { id: number; member: number; public_id?: string | null }
type RequestRow = {
  id: number
  opportunity: number
  candidate: number
  status: string
  completed_at?: string | Date | null
  public_id?: string | null
}
type FeedbackRow = {
  id: number
  request: number
  author_side: string
  public_id?: string | null
}

export type DemoHubSeedClient = {
  query: <R extends DbRow = DbRow>(text: string, params?: unknown[]) => Promise<R[]>
  transaction: <T>(work: (tx: Transaction) => Promise<T>) => Promise<T>
}

export type DemoHubSeedOptions = {
  reset?: boolean
  log?: (message: string) => void
}

export const resolveDictionaryIdBySlug = (
  items: DictionaryRow[],
  slug: string,
): number | null => items.find((item) => item.slug === slug)?.id ?? null

export const resolveDictionaryIdByName = (
  items: DictionaryRow[],
  name: string,
): number | null => items.find((item) => item.name === name)?.id ?? null

export const indexByDemoKey = <T extends { demoKey: string }>(items: T[]): Map<string, T> =>
  new Map(items.map((item) => [item.demoKey, item]))

export const resolveMemberId = (memberIds: Map<string, number>, demoKey: string): number => {
  const id = memberIds.get(demoKey)
  if (!id) {
    throw new Error(`Unknown member demoKey: ${demoKey}`)
  }
  return id
}

export const resolveOpportunityLookup = (referrerId: number, demoKey: string): string =>
  `${referrerId}:${demoKey}`

const logMessage = (options: DemoHubSeedOptions | undefined, message: string) => {
  options?.log?.(message)
}

const readAll = async <R extends DbRow>(client: DemoHubSeedClient, table: string): Promise<R[]> =>
  client.query<R>(`SELECT * FROM ${table}`)

const ensureSkills = async (
  client: DemoHubSeedClient,
  names: string[],
  skillByName: Map<string, number>,
  options?: DemoHubSeedOptions,
) => {
  for (const name of names) {
    if (skillByName.has(name)) {
      continue
    }
    const created = await client.query<{ id: number }>(
      `INSERT INTO tr_skills (name, slug, status, sort)
       VALUES ($1, $2, 'published', $3)
       RETURNING id`,
      [name, name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), skillByName.size + 1],
    )
    skillByName.set(name, created[0].id)
    logMessage(options, `Created skill: ${name}`)
  }
}

export const ensureCompanies = async (
  client: DemoHubSeedClient,
  names: string[],
  companyByName: Map<string, number>,
  options?: DemoHubSeedOptions,
) => {
  for (const name of names) {
    if (companyByName.has(name)) {
      continue
    }
    const created = await client.query<{ id: number }>(
      `INSERT INTO tr_companies (name, slug, status, sort)
       VALUES ($1, $2, 'published', $3)
       RETURNING id`,
      [name, name.toLowerCase().replace(/[^a-zа-я0-9]+/gi, '-'), companyByName.size + 1],
    )
    companyByName.set(name, created[0].id)
    logMessage(options, `Created company: ${name}`)
  }
}

const upsertMembers = async (
  client: DemoHubSeedClient,
  members: DemoMemberSeed[],
  options?: DemoHubSeedOptions,
): Promise<Map<string, number>> => {
  const existing = await readAll<MemberRow>(client, 'tr_members')
  const byTelegramId = new Map(existing.map((row) => [String(row.telegram_id), row]))
  const memberIds = new Map<string, number>()

  for (const member of members) {
    const telegramId = String(member.telegramId)
    const current = byTelegramId.get(telegramId)
    if (current) {
      await client.query(
        `UPDATE tr_members
         SET telegram_id = $1, telegram_username = $2, display_name = $3, role = $4, is_active = true
         WHERE id = $5`,
        [member.telegramId, member.username ?? null, member.displayName, member.role, current.id],
      )
      memberIds.set(member.demoKey, current.id)
      logMessage(options, `Updated member: ${member.displayName}`)
      continue
    }
    const payload = withPublicIdOnCreate({
      telegram_id: member.telegramId,
      telegram_username: member.username ?? null,
      display_name: member.displayName,
      role: member.role,
      is_active: true,
    })
    const created = await client.query<{ id: number }>(
      `INSERT INTO tr_members (public_id, telegram_id, telegram_username, display_name, role, is_active)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING id`,
      [
        payload.public_id,
        payload.telegram_id,
        payload.telegram_username,
        payload.display_name,
        payload.role,
      ],
    )
    const row: MemberRow = {
      id: created[0].id,
      telegram_id: member.telegramId,
      display_name: member.displayName,
      role: member.role,
    }
    memberIds.set(member.demoKey, created[0].id)
    byTelegramId.set(telegramId, row)
    logMessage(options, `Created member: ${member.displayName}`)
  }

  return memberIds
}

const resolveSkillIds = (skillNames: string[] | undefined, skillByName: Map<string, number>) =>
  (skillNames ?? [])
    .map((name) => skillByName.get(name))
    .filter((id): id is number => id !== undefined)

const buildProfilePayload = (
  seed: DemoProfileSeed,
  memberId: number,
  roleBySlug: Map<string, number>,
  gradeBySlug: Map<string, number>,
) => ({
  member: memberId,
  headline: seed.headline,
  role: seed.roleSlug ? roleBySlug.get(seed.roleSlug) ?? null : null,
  grade: seed.gradeSlug ? gradeBySlug.get(seed.gradeSlug) ?? null : null,
  experience_years: seed.experienceYears ?? null,
  search_status: seed.searchStatus ?? 'hired',
  is_anonymous: seed.isAnonymous ?? false,
})

const replaceProfileSkills = async (
  tx: Pick<Transaction, 'query'>,
  profileId: number,
  skillIds: number[],
) => {
  await tx.query('DELETE FROM tr_profiles_tr_skills WHERE tr_profiles_id = $1::int', [profileId])
  for (const skillId of skillIds) {
    await tx.query(
      'INSERT INTO tr_profiles_tr_skills (tr_profiles_id, tr_skills_id) VALUES ($1::int, $2::int)',
      [profileId, skillId],
    )
  }
}

const replaceOpportunitySkills = async (
  tx: Pick<Transaction, 'query'>,
  opportunityId: number,
  skillIds: number[],
) => {
  await tx.query('DELETE FROM tr_opportunities_tr_skills WHERE tr_opportunities_id = $1', [
    opportunityId,
  ])
  for (const skillId of skillIds) {
    await tx.query(
      'INSERT INTO tr_opportunities_tr_skills (tr_opportunities_id, tr_skills_id) VALUES ($1, $2)',
      [opportunityId, Number(skillId)],
    )
  }
}

const upsertProfiles = async (
  client: DemoHubSeedClient,
  profiles: DemoProfileSeed[],
  memberIds: Map<string, number>,
  roleBySlug: Map<string, number>,
  gradeBySlug: Map<string, number>,
  skillByName: Map<string, number>,
  options?: DemoHubSeedOptions,
): Promise<Map<string, number>> => {
  const existing = await readAll<ProfileRow>(client, 'tr_profiles')
  const byMemberId = new Map(existing.map((row) => [row.member, row]))
  const profileIds = new Map<string, number>()

  for (const seed of profiles) {
    const memberId = resolveMemberId(memberIds, seed.memberDemoKey)
    const payload = buildProfilePayload(seed, memberId, roleBySlug, gradeBySlug)
    const skillIds = resolveSkillIds(seed.skillNames, skillByName)
    const current = byMemberId.get(memberId)
    if (current) {
      await client.transaction(async (tx) => {
        await tx.query(
          `UPDATE tr_profiles
           SET member = $1, headline = $2, role = $3, grade = $4, experience_years = $5,
               search_status = $6, is_anonymous = $7
           WHERE id = $8`,
          [
            payload.member,
            payload.headline,
            payload.role,
            payload.grade,
            payload.experience_years,
            payload.search_status,
            payload.is_anonymous,
            current.id,
          ],
        )
        await replaceProfileSkills(tx, current.id, skillIds)
      })
      profileIds.set(seed.memberDemoKey, current.id)
      logMessage(options, `Updated profile: ${seed.memberDemoKey}`)
      continue
    }
    const createdId = await client.transaction(async (tx) => {
      const payloadWithId = withPublicIdOnCreate(payload)
      const rows = await tx.query<{ id: number }>(
        `INSERT INTO tr_profiles
           (public_id, member, headline, role, grade, experience_years, search_status, is_anonymous)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          payloadWithId.public_id,
          payloadWithId.member,
          payloadWithId.headline,
          payloadWithId.role,
          payloadWithId.grade,
          payloadWithId.experience_years,
          payloadWithId.search_status,
          payloadWithId.is_anonymous,
        ],
      )
      await replaceProfileSkills(tx, rows[0].id, skillIds)
      return rows[0].id
    })
    profileIds.set(seed.memberDemoKey, createdId)
    byMemberId.set(memberId, { id: createdId, member: memberId })
    logMessage(options, `Created profile: ${seed.memberDemoKey}`)
  }

  return profileIds
}

const patchProfiles = async (
  client: DemoHubSeedClient,
  patches: DemoProfilePatchSeed[],
  memberIds: Map<string, number>,
  skillByName: Map<string, number>,
  options?: DemoHubSeedOptions,
) => {
  const existing = await readAll<ProfileRow>(client, 'tr_profiles')
  const byMemberId = new Map(existing.map((row) => [row.member, row]))

  for (const patch of patches) {
    const memberId = resolveMemberId(memberIds, patch.memberDemoKey)
    const current = byMemberId.get(memberId)
    if (!current) {
      throw new Error(`Profile not found for member demoKey: ${patch.memberDemoKey}`)
    }
    const set: string[] = []
    const params: unknown[] = []
    if (patch.searchStatus) {
      set.push(`search_status = $${params.length + 1}`)
      params.push(patch.searchStatus)
    }
    if (patch.isAnonymous !== undefined) {
      set.push(`is_anonymous = $${params.length + 1}`)
      params.push(patch.isAnonymous)
    }
    const skillIds = patch.skillNames ? resolveSkillIds(patch.skillNames, skillByName) : null
    await client.transaction(async (tx) => {
      if (set.length > 0) {
        params.push(current.id)
        await tx.query(`UPDATE tr_profiles SET ${set.join(', ')} WHERE id = $${params.length}`, params)
      }
      if (skillIds) {
        await replaceProfileSkills(tx, current.id, skillIds)
      }
    })
    logMessage(options, `Patched profile: ${patch.memberDemoKey}`)
  }
}

const findExistingOpportunity = (
  opportunities: OpportunityRow[],
  referrerId: number,
  seed: DemoOpportunitySeed,
): OpportunityRow | undefined =>
  opportunities.find(
    (row) => row.referrer === referrerId && row.title === seed.title,
  )

const buildOpportunityPayload = (
  seed: DemoOpportunitySeed,
  referrerId: number,
  companyByName: Map<string, number>,
  roleBySlug: Map<string, number>,
  gradeBySlug: Map<string, number>,
  locationBySlug: Map<string, number>,
  workFormatBySlug: Map<string, number>,
) => {
  const companyId = resolveDictionaryIdByName([...companyByName.entries()].map(([name, id]) => ({
    id,
    name,
  })), seed.companyName)
  if (!companyId) {
    throw new Error(`Company not found: ${seed.companyName}`)
  }
  return {
    referrer: referrerId,
    company: companyId,
    role: seed.roleSlug ? roleBySlug.get(seed.roleSlug) ?? null : null,
    grade: seed.gradeSlug ? gradeBySlug.get(seed.gradeSlug) ?? null : null,
    location: seed.locationSlug ? locationBySlug.get(seed.locationSlug) ?? null : null,
    work_format: seed.workFormatSlug ? workFormatBySlug.get(seed.workFormatSlug) ?? null : null,
    title: seed.title,
    status: seed.status,
    referral_bonus: seed.referralBonus ?? null,
    interview_notes: seed.interviewNotes ?? '',
    vacancy_url: seed.vacancyUrl ?? null,
  }
}

const upsertOpportunities = async (
  client: DemoHubSeedClient,
  opportunities: DemoOpportunitySeed[],
  memberIds: Map<string, number>,
  companyByName: Map<string, number>,
  roleBySlug: Map<string, number>,
  gradeBySlug: Map<string, number>,
  locationBySlug: Map<string, number>,
  workFormatBySlug: Map<string, number>,
  skillByName: Map<string, number>,
  options?: DemoHubSeedOptions,
): Promise<Map<string, number>> => {
  const existing = await readAll<OpportunityRow>(client, 'tr_opportunities')
  const opportunityIds = new Map<string, number>()

  for (const seed of opportunities) {
    const referrerId = resolveMemberId(memberIds, seed.referrerDemoKey)
    const payload = buildOpportunityPayload(
      seed,
      referrerId,
      companyByName,
      roleBySlug,
      gradeBySlug,
      locationBySlug,
      workFormatBySlug,
    )
    const skillIds = resolveSkillIds(seed.skillNames, skillByName)
    const current = findExistingOpportunity(existing, referrerId, seed)
    if (current) {
      await client.transaction(async (tx) => {
        await tx.query(
          `UPDATE tr_opportunities
           SET referrer = $1, company = $2, role = $3, grade = $4, location = $5, work_format = $6,
               title = $7, status = $8, referral_bonus = $9, interview_notes = $10, vacancy_url = $11
           WHERE id = $12`,
          [
            payload.referrer,
            payload.company,
            payload.role,
            payload.grade,
            payload.location,
            payload.work_format,
            payload.title,
            payload.status,
            payload.referral_bonus,
            payload.interview_notes,
            payload.vacancy_url,
            current.id,
          ],
        )
        await replaceOpportunitySkills(tx, current.id, skillIds)
      })
      opportunityIds.set(seed.demoKey, current.id)
      logMessage(options, `Updated opportunity: ${seed.title}`)
      continue
    }
    const createdId = await client.transaction(async (tx) => {
      const payloadWithId = withPublicIdOnCreate(payload)
      const rows = await tx.query<{ id: number }>(
        `INSERT INTO tr_opportunities
           (public_id, referrer, company, role, grade, location, work_format,
            title, status, referral_bonus, interview_notes, vacancy_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id`,
        [
          payloadWithId.public_id,
          payloadWithId.referrer,
          payloadWithId.company,
          payloadWithId.role,
          payloadWithId.grade,
          payloadWithId.location,
          payloadWithId.work_format,
          payloadWithId.title,
          payloadWithId.status,
          payloadWithId.referral_bonus,
          payloadWithId.interview_notes,
          payloadWithId.vacancy_url,
        ],
      )
      await replaceOpportunitySkills(tx, rows[0].id, skillIds)
      return rows[0].id
    })
    opportunityIds.set(seed.demoKey, createdId)
    existing.push({ id: createdId, title: seed.title, referrer: referrerId })
    logMessage(options, `Created opportunity: ${seed.title}`)
  }

  return opportunityIds
}

const upsertRequests = async (
  client: DemoHubSeedClient,
  requests: DemoRequestSeed[],
  memberIds: Map<string, number>,
  profileIds: Map<string, number>,
  opportunityIds: Map<string, number>,
  options?: DemoHubSeedOptions,
): Promise<Map<string, number>> => {
  const existing = await readAll<RequestRow>(client, 'tr_referral_requests')
  const requestIds = new Map<string, number>()

  for (const seed of requests) {
    const opportunityId = opportunityIds.get(seed.opportunityDemoKey)
    const candidateId = resolveMemberId(memberIds, seed.candidateDemoKey)
    if (!opportunityId) {
      throw new Error(`Unknown opportunity demoKey: ${seed.opportunityDemoKey}`)
    }
    const profileDemoKey = seed.candidateDemoKey
    let resolvedProfileId = profileIds.get(profileDemoKey)
    if (!resolvedProfileId) {
      const profiles = await client.query<{ id: number }>(
        'SELECT id FROM tr_profiles WHERE member = $1 LIMIT 1',
        [candidateId],
      )
      resolvedProfileId = profiles[0]?.id
      if (resolvedProfileId) {
        profileIds.set(profileDemoKey, resolvedProfileId)
      }
    }
    if (!resolvedProfileId) {
      throw new Error(`Profile not found for candidate: ${seed.candidateDemoKey}`)
    }

    const current = existing.find(
      (row) => row.opportunity === opportunityId && row.candidate === candidateId,
    )
    const completedAt =
      seed.status === 'completed'
        ? current?.status === 'completed' && current.completed_at
          ? current.completed_at
          : new Date().toISOString()
        : null
    if (current) {
      await client.query(
        `UPDATE tr_referral_requests
         SET opportunity = $1, candidate = $2, profile = $3, message = $4, status = $5, completed_at = $6
         WHERE id = $7`,
        [
          opportunityId,
          candidateId,
          resolvedProfileId,
          seed.message ?? null,
          seed.status,
          completedAt,
          current.id,
        ],
      )
      requestIds.set(seed.demoKey, current.id)
      logMessage(options, `Updated request: ${seed.demoKey}`)
      continue
    }
    const payload = withPublicIdOnCreate({
      opportunity: opportunityId,
      candidate: candidateId,
      profile: resolvedProfileId,
      message: seed.message ?? null,
      status: seed.status,
      completed_at: completedAt,
    })
    const created = await client.query<{ id: number }>(
      `INSERT INTO tr_referral_requests
         (public_id, opportunity, candidate, profile, message, status, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        payload.public_id,
        payload.opportunity,
        payload.candidate,
        payload.profile,
        payload.message,
        payload.status,
        payload.completed_at,
      ],
    )
    requestIds.set(seed.demoKey, created[0].id)
    existing.push({
      id: created[0].id,
      opportunity: opportunityId,
      candidate: candidateId,
      status: seed.status,
    })
    logMessage(options, `Created request: ${seed.demoKey}`)
  }

  return requestIds
}

const upsertFeedback = async (
  client: DemoHubSeedClient,
  feedback: DemoFeedbackSeed[],
  memberIds: Map<string, number>,
  requestIds: Map<string, number>,
  options?: DemoHubSeedOptions,
) => {
  const existing = await readAll<FeedbackRow>(client, 'tr_referral_feedback')

  for (const seed of feedback) {
    const requestId = requestIds.get(seed.requestDemoKey)
    const authorId = resolveMemberId(memberIds, seed.authorDemoKey)
    if (!requestId) {
      throw new Error(`Unknown request demoKey: ${seed.requestDemoKey}`)
    }
    const current = existing.find(
      (row) => row.request === requestId && row.author_side === seed.authorSide,
    )
    if (current) {
      await client.query(
        `UPDATE tr_referral_feedback
         SET request = $1, author = $2, author_side = $3, rating = $4, text = $5, would_recommend = $6
         WHERE id = $7`,
        [requestId, authorId, seed.authorSide, seed.rating, seed.text, seed.wouldRecommend, current.id],
      )
      logMessage(options, `Updated feedback: ${seed.demoKey}`)
      continue
    }
    const payload = withPublicIdOnCreate({
      request: requestId,
      author: authorId,
      author_side: seed.authorSide,
      rating: seed.rating,
      text: seed.text,
      would_recommend: seed.wouldRecommend,
    })
    await client.query(
      `INSERT INTO tr_referral_feedback
         (public_id, request, author, author_side, rating, text, would_recommend)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        payload.public_id,
        payload.request,
        payload.author,
        payload.author_side,
        payload.rating,
        payload.text,
        payload.would_recommend,
      ],
    )
    logMessage(options, `Created feedback: ${seed.demoKey}`)
  }
}

const fillMissingPublicId = async (
  client: DemoHubSeedClient,
  table: string,
  row: PublicIdRow,
): Promise<boolean> => {
  if (row.public_id) {
    return false
  }
  await client.query(
    `UPDATE ${table} SET public_id = $1 WHERE id = $2 AND public_id IS NULL`,
    [createPublicId(), row.id],
  )
  return true
}

const backfillSavedDemoPublicIds = async (
  client: DemoHubSeedClient,
  manifest: DemoHubManifest,
  options?: DemoHubSeedOptions,
) => {
  const manifestTelegramIds = new Set(
    manifest.members.map((member) => String(member.telegramId)),
  )
  const members = await readAll<MemberRow>(client, 'tr_members')
  const demoMembers = members.filter((member) =>
    manifestTelegramIds.has(String(member.telegram_id)),
  )
  const demoMemberIds = new Set(demoMembers.map((member) => member.id))

  let updated = 0
  for (const member of demoMembers) {
    if (await fillMissingPublicId(client, 'tr_members', member)) {
      updated += 1
    }
  }

  const profiles = await readAll<ProfileRow>(client, 'tr_profiles')
  for (const profile of profiles) {
    if (
      demoMemberIds.has(profile.member) &&
      (await fillMissingPublicId(client, 'tr_profiles', profile))
    ) {
      updated += 1
    }
  }

  const opportunities = await readAll<OpportunityRow>(client, 'tr_opportunities')
  const demoOpportunities = opportunities.filter((row) => demoMemberIds.has(row.referrer))
  const demoOpportunityIds = new Set(demoOpportunities.map((row) => row.id))
  for (const opportunity of demoOpportunities) {
    if (await fillMissingPublicId(client, 'tr_opportunities', opportunity)) {
      updated += 1
    }
  }

  const requests = await readAll<RequestRow>(client, 'tr_referral_requests')
  const demoRequests = requests.filter(
    (row) => demoOpportunityIds.has(row.opportunity) && demoMemberIds.has(row.candidate),
  )
  const demoRequestIds = new Set(demoRequests.map((row) => row.id))
  for (const request of demoRequests) {
    if (await fillMissingPublicId(client, 'tr_referral_requests', request)) {
      updated += 1
    }
  }

  const feedback = await readAll<FeedbackRow>(client, 'tr_referral_feedback')
  for (const row of feedback) {
    if (
      demoRequestIds.has(row.request) &&
      (await fillMissingPublicId(client, 'tr_referral_feedback', row))
    ) {
      updated += 1
    }
  }

  if (updated > 0) {
    logMessage(options, `Backfilled ${updated} demo public_id values`)
  }
}

const resetDemoData = async (
  client: DemoHubSeedClient,
  manifest: DemoHubManifest,
  options?: DemoHubSeedOptions,
) => {
  const members = await readAll<MemberRow>(client, 'tr_members')
  const manifestTelegramIds = new Set(
    manifest.members.map((member) => String(member.telegramId)),
  )
  const demoMembers = members.filter((member) =>
    manifestTelegramIds.has(String(member.telegram_id)),
  )
  const demoMemberIds = new Set(demoMembers.map((member) => member.id))

  const opportunities = await readAll<OpportunityRow>(client, 'tr_opportunities')
  const demoOpportunities = opportunities.filter((row) => demoMemberIds.has(row.referrer))
  const demoOpportunityIds = new Set(demoOpportunities.map((row) => row.id))
  const opportunityById = new Map(opportunities.map((row) => [row.id, row]))

  const requests = await readAll<RequestRow>(client, 'tr_referral_requests')
  const mixedRequests = requests.filter((row) => {
    const candidateIsDemo = demoMemberIds.has(row.candidate)
    const opportunity = opportunityById.get(row.opportunity)
    const opportunityIsDemo = opportunity ? demoMemberIds.has(opportunity.referrer) : false
    return candidateIsDemo !== opportunityIsDemo
  })
  if (mixedRequests.length > 0) {
    const mixed = mixedRequests[0]
    throw new Error(
      `Cannot reset demo data: request ${mixed.id} mixes demo and non-demo participants`,
    )
  }

  const demoRequests = requests.filter(
    (row) => demoOpportunityIds.has(row.opportunity) && demoMemberIds.has(row.candidate),
  )
  const demoRequestIds = new Set(demoRequests.map((row) => row.id))

  const feedback = await readAll<FeedbackRow>(client, 'tr_referral_feedback')
  const demoFeedback = feedback.filter((row) => demoRequestIds.has(row.request))
  for (const row of demoFeedback) {
    await client.query('DELETE FROM tr_referral_feedback WHERE id = $1', [row.id])
  }
  logMessage(options, `Deleted ${demoFeedback.length} demo feedback rows`)

  for (const row of demoRequests) {
    await client.query('DELETE FROM tr_referral_requests WHERE id = $1', [row.id])
  }
  logMessage(options, 'Deleted demo-range requests')

  for (const row of demoOpportunities) {
    await client.query('DELETE FROM tr_opportunities WHERE id = $1', [row.id])
  }
  logMessage(options, 'Deleted demo-range opportunities')

  const demoUserTelegramId = String(
    manifest.members.find((member) => member.demoKey === 'demo-user')?.telegramId ?? '',
  )
  const npcMembers = demoMembers.filter(
    (member) => String(member.telegram_id) !== demoUserTelegramId,
  )
  const npcMemberIds = new Set(npcMembers.map((member) => member.id))
  const profiles = await readAll<ProfileRow>(client, 'tr_profiles')
  for (const profile of profiles) {
    if (!npcMemberIds.has(profile.member)) {
      continue
    }
    await client.query('DELETE FROM tr_profiles WHERE id = $1', [profile.id])
  }
  for (const member of npcMembers) {
    await client.query('DELETE FROM tr_members WHERE id = $1', [member.id])
  }
  logMessage(options, 'Deleted NPC members and profiles')
}

export const runDemoHubSeed = async (
  client: DemoHubSeedClient,
  manifest: DemoHubManifest,
  options?: DemoHubSeedOptions,
) => {
  if (!options?.reset) {
    const backfilled = await backfillPublicIds(client, options)
    if (backfilled > 0) {
      logMessage(options, `Backfilled ${backfilled} public_id values`)
    }
  }

  if (options?.reset) {
    await resetDemoData(client, manifest, options)
  }

  const [roles, grades, locations, workFormats, companies, skills] = await Promise.all([
    readAll<DictionaryRow>(client, 'tr_roles'),
    readAll<DictionaryRow>(client, 'tr_grades'),
    readAll<DictionaryRow>(client, 'tr_locations'),
    readAll<DictionaryRow>(client, 'tr_work_formats'),
    readAll<DictionaryRow>(client, 'tr_companies'),
    readAll<DictionaryRow>(client, 'tr_skills'),
  ])

  const roleBySlug = new Map(roles.filter((row) => row.slug).map((row) => [row.slug!, row.id]))
  const gradeBySlug = new Map(grades.filter((row) => row.slug).map((row) => [row.slug!, row.id]))
  const locationBySlug = new Map(
    locations.filter((row) => row.slug).map((row) => [row.slug!, row.id]),
  )
  const workFormatBySlug = new Map(
    workFormats.filter((row) => row.slug).map((row) => [row.slug!, row.id]),
  )
  const companyByName = new Map(companies.map((row) => [row.name, row.id]))
  const skillByName = new Map(skills.map((row) => [row.name, row.id]))

  const allSkillNames = [
    ...manifest.skills,
    ...manifest.profiles.flatMap((profile) => profile.skillNames ?? []),
    ...manifest.profilePatches.flatMap((patch) => patch.skillNames ?? []),
    ...manifest.opportunities.flatMap((opportunity) => opportunity.skillNames ?? []),
  ]
  await ensureSkills(client, [...new Set(allSkillNames)], skillByName, options)

  const companyNames = [...new Set(manifest.opportunities.map((item) => item.companyName))]
  await ensureCompanies(client, companyNames, companyByName, options)

  const memberIds = await upsertMembers(client, manifest.members, options)
  const profileIds = await upsertProfiles(
    client,
    manifest.profiles,
    memberIds,
    roleBySlug,
    gradeBySlug,
    skillByName,
    options,
  )
  await patchProfiles(client, manifest.profilePatches, memberIds, skillByName, options)

  const demoMemberId = resolveMemberId(memberIds, 'demo-user')
  const demoProfiles = await client.query<ProfileRow>(
    'SELECT id FROM tr_profiles WHERE member = $1 LIMIT 1',
    [demoMemberId],
  )
  if (demoProfiles[0]) {
    profileIds.set('demo-user', demoProfiles[0].id)
  }

  const opportunityIds = await upsertOpportunities(
    client,
    manifest.opportunities,
    memberIds,
    companyByName,
    roleBySlug,
    gradeBySlug,
    locationBySlug,
    workFormatBySlug,
    skillByName,
    options,
  )
  const requestIds = await upsertRequests(
    client,
    manifest.requests,
    memberIds,
    profileIds,
    opportunityIds,
    options,
  )
  await upsertFeedback(client, manifest.feedback, memberIds, requestIds, options)

  if (options?.reset) {
    await backfillSavedDemoPublicIds(client, manifest, options)
  }

  return { memberIds, profileIds, opportunityIds, requestIds }
}

export const createDemoHubSeedClient = (): DemoHubSeedClient => {
  resolveDbConnection()
  return { query, transaction }
}
