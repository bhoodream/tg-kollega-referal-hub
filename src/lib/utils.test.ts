import { describe, expect, it } from 'vitest'
import {
  countSkillOverlap,
  normalizeName,
  normalizeSkills,
  resolveSkillIds,
  slugify,
} from './utils'
import { resolveRelationId, sameRelationId } from './relationId'

describe('utils', () => {
  it('slugifies names', () => {
    expect(slugify('  React Native  ')).toBe('react-native')
  })

  it('normalizes whitespace', () => {
    expect(normalizeName('  Go   Lang ')).toBe('Go Lang')
  })

  it('counts skill overlap', () => {
    expect(countSkillOverlap(['a', 'b', 'c'], ['b', 'c', 'd'])).toBe(2)
  })

  it('normalizes m2m junction skills from Directus', () => {
    expect(
      normalizeSkills([
        { tr_skills_id: { id: '3', name: 'Go' } },
        { tr_skills_id: { id: '5', name: 'React' } },
      ]),
    ).toEqual([
      { id: '3', name: 'Go' },
      { id: '5', name: 'React' },
    ])
  })

  it('resolves skill ids from junction rows', () => {
    expect(
      resolveSkillIds([{ tr_skills_id: { id: '7', name: 'TypeScript' } }]),
    ).toEqual(['7'])
  })

  it('resolves integer relation ids from Directus', () => {
    expect(resolveRelationId(12)).toBe('12')
    expect(resolveRelationId({ id: 12 })).toBe('12')
    expect(resolveRelationId('12')).toBe('12')
  })

  it('compares relation ids regardless of Directus value type', () => {
    expect(sameRelationId(12, '12')).toBe(true)
    expect(sameRelationId({ id: 12 }, 12)).toBe(true)
    expect(sameRelationId('12', '13')).toBe(false)
  })
})
