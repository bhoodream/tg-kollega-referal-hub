import type { DictionaryItem } from './types'
import {
  resolveRelationId,
  sameRelationId,
  toRelationId,
} from './relationId'

export { resolveRelationId, sameRelationId, toRelationId } from './relationId'
export type { RelationId, RelationRef } from './relationId'

export const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item'

export const normalizeName = (value: string): string => value.trim().replace(/\s+/g, ' ')

type SkillRelation =
  | string
  | DictionaryItem
  | { tr_skills_id: string | DictionaryItem | null }

export const normalizeSkills = (
  skills: SkillRelation[] | null | undefined,
): DictionaryItem[] => {
  if (!skills?.length) {
    return []
  }

  return skills.flatMap((skill) => {
    if (typeof skill === 'string') {
      return [{ id: skill, name: skill }]
    }

    if ('tr_skills_id' in skill) {
      const related = skill.tr_skills_id
      if (!related) {
        return []
      }
      if (typeof related === 'string') {
        return [{ id: related, name: related }]
      }
      return [{ id: String(related.id), name: related.name ?? String(related.id) }]
    }

    return [{ id: String(skill.id), name: skill.name ?? String(skill.id) }]
  })
}

export const resolveSkillIds = (
  skills: SkillRelation[] | null | undefined,
): string[] => normalizeSkills(skills).map((skill) => skill.id)

export const countSkillOverlap = (left: string[], right: string[]): number => {
  const rightSet = new Set(right)
  return left.filter((id) => rightSet.has(id)).length
}
