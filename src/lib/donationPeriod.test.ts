import { describe, expect, it } from 'vitest'
import { resolveDonationMonthRange } from './donationPeriod'

describe('donationPeriod', () => {
  it('resolves current UTC month range and Russian label', () => {
    const range = resolveDonationMonthRange(new Date('2026-07-15T12:00:00.000Z'))

    expect(range.label).toBe('Июль 2026')
    expect(range.start).toBe('2026-07-01T00:00:00.000Z')
    expect(range.end).toBe('2026-07-31T23:59:59.999Z')
  })
})
