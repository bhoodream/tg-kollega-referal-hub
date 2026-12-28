import type { DictionaryItem } from './types'
import { resolveRelationId } from './relationId'
import { normalizeSkills } from './utils'
import type { OpportunityCard } from './opportunityCardModel'
import type { TrProfile } from './types'

type DictionaryRelationSeed =
  | string
  | DictionaryItem
  | { id: string | number; name?: string }
  | null
  | undefined

export const readDictionaryItemSeed = (value: DictionaryRelationSeed): DictionaryItem | null => {
  if (!value || typeof value === 'string') {
    return null
  }

  const id = resolveRelationId(value)
  if (!id) {
    return null
  }

  const name = 'name' in value && typeof value.name === 'string' ? value.name : id
  return { id, name }
}

export const readOpportunityDictionarySeed = (
  opportunity: OpportunityCard,
  field: 'company' | 'role' | 'grade' | 'location' | 'work_format',
): DictionaryItem[] => {
  const relationByField = {
    company: opportunity.company,
    role: opportunity.role,
    grade: opportunity.grade,
    location: opportunity.location,
    work_format: opportunity.work_format,
  } as const
  const seed = readDictionaryItemSeed(relationByField[field])
  return seed ? [seed] : []
}

export const readOpportunitySkillSeeds = (opportunity: OpportunityCard): DictionaryItem[] =>
  normalizeSkills(opportunity.skills)

/** @deprecated Pass field-specific seeds to each dictionary select to avoid cross-type id collisions. */
export const readOpportunityDictionarySeeds = (opportunity: OpportunityCard): DictionaryItem[] => {
  const relationSeeds = [
    readDictionaryItemSeed(opportunity.company),
    readDictionaryItemSeed(opportunity.role),
    readDictionaryItemSeed(opportunity.grade),
    readDictionaryItemSeed(opportunity.location),
    readDictionaryItemSeed(opportunity.work_format),
  ].filter((item): item is DictionaryItem => Boolean(item))

  return [...relationSeeds, ...normalizeSkills(opportunity.skills)]
}

export const readProfileDictionarySeed = (
  profile: TrProfile,
  field: 'company' | 'role' | 'grade' | 'location' | 'work_format',
): DictionaryItem[] => {
  const relationByField = {
    company: profile.company,
    role: profile.role,
    grade: profile.grade,
    location: profile.location,
    work_format: profile.work_format,
  } as const
  const seed = readDictionaryItemSeed(relationByField[field])
  return seed ? [seed] : []
}

export const readProfileSkillSeeds = (profile: TrProfile): DictionaryItem[] =>
  normalizeSkills(profile.skills)

/** @deprecated Pass field-specific seeds to each dictionary select to avoid cross-type id collisions. */
export const readProfileDictionarySeeds = (profile: TrProfile): DictionaryItem[] => {
  const relationSeeds = [
    readDictionaryItemSeed(profile.company),
    readDictionaryItemSeed(profile.role),
    readDictionaryItemSeed(profile.grade),
    readDictionaryItemSeed(profile.location),
    readDictionaryItemSeed(profile.work_format),
  ].filter((item): item is DictionaryItem => Boolean(item))

  return [...relationSeeds, ...normalizeSkills(profile.skills)]
}
