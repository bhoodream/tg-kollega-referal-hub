import { describe, expect, it } from 'vitest'
import { scoreOpportunityMatch, sortOpportunitiesByMatch } from './opportunityMatch'
import type { MatchingProfileInput } from './matchingProfile'
import type { TrOpportunity } from './types'

const baseOpportunity = (overrides: Partial<TrOpportunity> = {}): TrOpportunity => ({
  id: '1',
  title: 'Backend',
  status: 'published',
  referrer: '10',
  company: { id: 'c1', name: 'Acme' },
  ...overrides,
})

const profile: MatchingProfileInput = {
  headline: 'Backend dev',
  roleId: 'role-1',
  gradeId: 'grade-1',
  locationId: 'loc-1',
  workFormatId: 'format-1',
  skillIds: ['skill-1', 'skill-2'],
}

describe('scoreOpportunityMatch', () => {
  it('scores role, grade, market, work format and overlapping skills', () => {
    const result = scoreOpportunityMatch(profile, baseOpportunity({
      role: { id: 'role-1', name: 'Backend' },
      grade: { id: 'grade-1', name: 'Senior' },
      location: { id: 'loc-1', name: 'РФ' },
      work_format: { id: 'format-1', name: 'Удалённо' },
      skills: [
        { id: 'skill-1', name: 'Go' },
        { id: 'skill-2', name: 'Kubernetes' },
        { id: 'skill-3', name: 'PostgreSQL' },
      ],
    }))

    expect(result.score).toBe(6)
    expect(result.matchedFields).toEqual({
      role: true,
      grade: true,
      location: true,
      workFormat: true,
    })
    expect(result.matchedSkillIds).toEqual(['skill-1', 'skill-2'])
  })

  it('ignores unset opportunity fields', () => {
    const result = scoreOpportunityMatch(profile, baseOpportunity({
      role: { id: 'role-1', name: 'Backend' },
      skills: [{ id: 'skill-1', name: 'Go' }],
    }))

    expect(result.score).toBe(2)
    expect(result.matchedFields).toEqual({
      role: true,
      grade: false,
      location: false,
      workFormat: false,
    })
    expect(result.matchedSkillIds).toEqual(['skill-1'])
  })

  it('returns zero when nothing overlaps', () => {
    const result = scoreOpportunityMatch(profile, baseOpportunity({
      role: { id: 'role-9', name: 'Frontend' },
      grade: { id: 'grade-9', name: 'Junior' },
      location: { id: 'loc-9', name: 'Глобал' },
      work_format: { id: 'format-9', name: 'Офис' },
      skills: [{ id: 'skill-9', name: 'Figma' }],
    }))

    expect(result.score).toBe(0)
    expect(result.matchedFields).toEqual({
      role: false,
      grade: false,
      location: false,
      workFormat: false,
    })
    expect(result.matchedSkillIds).toEqual([])
  })
})

describe('sortOpportunitiesByMatch', () => {
  it('sorts by match score descending, then by date_created', () => {
    const sorted = sortOpportunitiesByMatch(
      [
        { ...baseOpportunity({ id: '1', date_created: '2024-01-03' }), matchScore: 1 },
        { ...baseOpportunity({ id: '2', date_created: '2024-01-01' }), matchScore: 3 },
        { ...baseOpportunity({ id: '3', date_created: '2024-01-02' }), matchScore: 3 },
      ],
    )

    expect(sorted.map((item) => item.id)).toEqual(['3', '2', '1'])
  })
})
