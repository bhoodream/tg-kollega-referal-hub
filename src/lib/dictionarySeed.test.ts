import { describe, expect, it } from 'vitest'
import {
  readDictionaryItemSeed,
  readOpportunityDictionarySeed,
  readOpportunityDictionarySeeds,
} from './dictionarySeed'
import type { OpportunityCard } from './opportunityCardModel'

describe('dictionarySeed', () => {
  it('reads dictionary item seed from expanded relation', () => {
    expect(readDictionaryItemSeed({ id: '4', name: 'Сбер' })).toEqual({ id: '4', name: 'Сбер' })
  })

  it('collects opportunity dictionary seeds including skills', () => {
    const opportunity = {
      company: { id: '4', name: 'Сбер' },
      role: { id: '1', name: 'Frontend' },
      skills: [{ tr_skills_id: { id: '2', name: 'React' } }],
    } as OpportunityCard

    expect(readOpportunityDictionarySeeds(opportunity)).toEqual([
      { id: '4', name: 'Сбер' },
      { id: '1', name: 'Frontend' },
      { id: '2', name: 'React' },
    ])
  })

  it('returns field-specific seed without cross-type id collisions', () => {
    const opportunity = {
      company: { id: '1', name: 'Сбер' },
      grade: { id: '1', name: 'Middle' },
      work_format: { id: '1', name: 'Удалённо' },
      skills: [{ tr_skills_id: { id: '1', name: 'Next.js' } }],
    } as OpportunityCard

    expect(readOpportunityDictionarySeed(opportunity, 'company')).toEqual([{ id: '1', name: 'Сбер' }])
    expect(readOpportunityDictionarySeed(opportunity, 'grade')).toEqual([{ id: '1', name: 'Middle' }])
    expect(readOpportunityDictionarySeed(opportunity, 'work_format')).toEqual([
      { id: '1', name: 'Удалённо' },
    ])
  })
})
