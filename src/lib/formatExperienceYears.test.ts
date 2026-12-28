import { describe, expect, it } from 'vitest'
import { formatExperienceYears } from './formatExperienceYears'

describe('formatExperienceYears', () => {
  it('uses год for one year', () => {
    expect(formatExperienceYears(1)).toBe('1 год')
  })

  it('uses лет for other counts', () => {
    expect(formatExperienceYears(0)).toBe('0 лет')
    expect(formatExperienceYears(5)).toBe('5 лет')
  })

  it('uses года for 2–4 and 22–24', () => {
    expect(formatExperienceYears(2)).toBe('2 года')
    expect(formatExperienceYears(3)).toBe('3 года')
    expect(formatExperienceYears(4)).toBe('4 года')
    expect(formatExperienceYears(22)).toBe('22 года')
    expect(formatExperienceYears(23)).toBe('23 года')
    expect(formatExperienceYears(24)).toBe('24 года')
  })

  it('uses лет for 11–14', () => {
    expect(formatExperienceYears(11)).toBe('11 лет')
    expect(formatExperienceYears(12)).toBe('12 лет')
    expect(formatExperienceYears(13)).toBe('13 лет')
    expect(formatExperienceYears(14)).toBe('14 лет')
  })

  it('uses год for 21', () => {
    expect(formatExperienceYears(21)).toBe('21 год')
  })
})
