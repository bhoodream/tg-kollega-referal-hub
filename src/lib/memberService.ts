import { isUniqueViolation, query } from './db'
import { withPublicIdOnCreate } from './publicId'
import type { MemberRole, TrMember } from './types'

type UpsertMemberInput = {
  telegramId: number
  displayName: string
  username?: string
  photoUrl?: string | null
}

type MemberPatch = Record<string, string | boolean | null>

const normalizeMember = (member: TrMember): TrMember => ({
  ...member,
  id: String(member.id),
  telegram_id: Number(member.telegram_id),
})

const normalizeRow = (row: TrMember | undefined): TrMember => {
  if (!row) {
    throw new Error('Not found')
  }
  return normalizeMember(row)
}

const buildMemberPatch = ({
  displayName,
  username,
  photoUrl,
  existingPhotoUrl,
}: {
  displayName: string
  username?: string
  photoUrl?: string | null
  existingPhotoUrl?: string | null
}): MemberPatch => {
  const patch: MemberPatch = {
    display_name: displayName,
    telegram_username: username ?? null,
    is_active: true,
  }

  const normalizedPhotoUrl = photoUrl ?? null
  if (normalizedPhotoUrl !== (existingPhotoUrl ?? null)) {
    patch.photo_url = normalizedPhotoUrl
  }

  return patch
}

const updateMember = async (
  id: string,
  patch: MemberPatch,
): Promise<TrMember> => {
  const keys = Object.keys(patch)
  const setClause = keys.map((key, index) => `${key} = $${index + 1}`).join(', ')
  const rows = await query<TrMember>(
    `UPDATE tr_members SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`,
    [...Object.values(patch), id],
  )
  return normalizeRow(rows[0])
}

const insertMember = async (payload: Record<string, unknown>): Promise<TrMember> => {
  const keys = Object.keys(payload)
  const columns = keys.join(', ')
  const placeholders = keys.map((_, index) => `$${index + 1}`).join(', ')
  const rows = await query<TrMember>(
    `INSERT INTO tr_members (${columns}) VALUES (${placeholders}) RETURNING *`,
    Object.values(payload),
  )
  return normalizeRow(rows[0])
}

export const findMemberByTelegramId = async (
  telegramId: number | string,
): Promise<TrMember | null> => {
  const rows = await query<TrMember>(
    'SELECT * FROM tr_members WHERE telegram_id = $1 LIMIT 1',
    [Number(telegramId)],
  )

  return rows[0] ? normalizeMember(rows[0]) : null
}

export const ensureMemberBothRole = async (member: TrMember): Promise<TrMember> => {
  if (member.role === 'both') {
    return member
  }

  const rows = await query<TrMember>(
    "UPDATE tr_members SET role = 'both' WHERE id = $1 RETURNING *",
    [member.id],
  )
  return normalizeRow(rows[0])
}

export const upsertMemberByTelegramId = async ({
  telegramId,
  displayName,
  username,
  photoUrl,
}: UpsertMemberInput): Promise<TrMember> => {
  const existing = await findMemberByTelegramId(telegramId)
  const patch = buildMemberPatch({
    displayName,
    username,
    photoUrl,
    existingPhotoUrl: existing?.photo_url,
  })

  if (existing) {
    return updateMember(existing.id, patch)
  }

  try {
    return await insertMember(withPublicIdOnCreate({
      telegram_id: telegramId,
      ...patch,
      photo_url: photoUrl ?? null,
      role: 'both' satisfies MemberRole,
    }))
  } catch (error) {
    if (!isUniqueViolation(error)) {
      throw error
    }

    const raced = await findMemberByTelegramId(telegramId)
    if (!raced) {
      throw error
    }

    const racedPatch = buildMemberPatch({
      displayName,
      username,
      photoUrl,
      existingPhotoUrl: raced.photo_url,
    })

    return updateMember(raced.id, racedPatch)
  }
}
