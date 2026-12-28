import { describe, expect, it } from 'vitest'
import { buildReferrerHrPitch } from './referrerHrPitch'

describe('buildReferrerHrPitch', () => {
  it('builds a copy-ready HR pitch', () => {
    const pitch = buildReferrerHrPitch({
      candidateDisplayName: 'Мария',
      headline: 'Senior Frontend',
      roleName: 'Frontend',
      gradeName: 'Senior',
      skills: ['React', 'TypeScript'],
      opportunityTitle: 'FE Lead',
      companyName: 'Acme',
      message: 'Готова к интервью на следующей неделе',
      cvUrl: 'https://example.com/cv.pdf',
    })

    expect(pitch).toContain('Мария')
    expect(pitch).toContain('FE Lead')
    expect(pitch).toContain('Acme')
    expect(pitch).toContain('React, TypeScript')
    expect(pitch).toContain('https://example.com/cv.pdf')
  })
})
