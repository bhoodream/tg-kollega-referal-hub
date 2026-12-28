import type { MemberDirectoryEntry, TrProfile } from './types'
import { resolveMemberSearchSignalPresentation } from './statusStyles'

const readDictionaryName = (
  value:
    | TrProfile['company']
    | TrProfile['role']
    | TrProfile['grade']
    | TrProfile['location']
    | TrProfile['work_format'],
): string | null => {
  if (!value || typeof value === 'string' || typeof value === 'number') {
    return null
  }

  return value.name?.trim() || null
}

export const readMemberDirectoryTitle = (entry: MemberDirectoryEntry): string => {
  if (entry.profile?.is_anonymous) {
    const headline = entry.profile.headline?.trim()
    return headline ? `${headline} (анонимно)` : 'Участник (анонимно)'
  }

  return entry.member.display_name?.trim() || 'Участник'
}

export const readMemberDirectorySubtitle = (entry: MemberDirectoryEntry): string => {
  if (!entry.profile) {
    return 'Профиль не заполнен'
  }

  const headline = entry.profile.headline?.trim()
  if (headline) {
    return headline
  }

  const roleLabel = readMemberProfileRoleLabel(entry.profile)
  const gradeLabel = readMemberProfileGradeLabel(entry.profile)
  const companyLabel = readMemberProfileCompanyLabel(entry.profile)
  const professionalParts = [companyLabel, roleLabel, gradeLabel].filter(
    (value): value is string => Boolean(value),
  )
  if (professionalParts.length) {
    return professionalParts.join(' · ')
  }

  return 'Профиль не заполнен'
}

export const readMemberSearchSignalLabel = (entry: MemberDirectoryEntry): string | null =>
  resolveMemberSearchSignalPresentation(entry.profile?.search_status)?.label ?? null

export const readMemberDirectoryUsername = (entry: MemberDirectoryEntry): string | null => {
  if (entry.profile?.is_anonymous) {
    return null
  }

  const username = entry.member.telegram_username?.trim()
  return username ? `@${username}` : null
}

export const readMemberActiveLabel = (entry: MemberDirectoryEntry): string | null =>
  entry.member.is_active === false ? 'Неактивен' : null

export const readMemberProfileRoleLabel = (profile: TrProfile | null): string | null =>
  readDictionaryName(profile?.role ?? null)

export const readMemberProfileCompanyLabel = (profile: TrProfile | null): string | null =>
  readDictionaryName(profile?.company ?? null)

export const readMemberProfileGradeLabel = (profile: TrProfile | null): string | null =>
  readDictionaryName(profile?.grade ?? null)

export const readMemberProfileLocationLabel = (profile: TrProfile | null): string | null =>
  readDictionaryName(profile?.location ?? null)

export const readMemberProfileWorkFormatLabel = (profile: TrProfile | null): string | null =>
  readDictionaryName(profile?.work_format ?? null)

export const readMemberProfileSkillNames = (profile: TrProfile | null): string[] => {
  if (!profile?.skills) {
    return []
  }

  return profile.skills
    .map((skill) => {
      if (!skill || typeof skill === 'string' || typeof skill === 'number') {
        return null
      }

      if ('tr_skills_id' in skill) {
        const nested = skill.tr_skills_id
        if (!nested || typeof nested === 'string' || typeof nested === 'number') {
          return null
        }
        return nested.name?.trim() || null
      }

      return skill.name?.trim() || null
    })
    .filter((value): value is string => Boolean(value))
}
