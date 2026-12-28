import { describe, expect, it } from 'vitest'
import * as donationFormatters from './formatDonationTotals'
import {
  formatDonationStars,
  formatHubStarsActivityLine,
  formatPersonalStarsDonationLine,
} from './formatDonationTotals'

const formatterExports = [
  'formatDonationRub',
  'formatDonationStars',
  'formatHubStarsActivityLine',
  'formatPersonalStarsDonationLine',
]

describe('formatDonationTotals', () => {
  it('formats a stars amount', () => {
    expect(formatDonationStars(50)).toBe('50 ★')
  })

  it('builds personal stars donation line', () => {
    expect(formatPersonalStarsDonationLine(50)).toBe('Ваш донат Stars: 50 ★')
    expect(formatPersonalStarsDonationLine(0)).toBeNull()
  })

  it('builds hub stars activity line only when there is activity', () => {
    expect(formatHubStarsActivityLine(0, 0)).toBeNull()
    expect(formatHubStarsActivityLine(120, 0)).toBe('120 ★ в хабе')
    expect(formatHubStarsActivityLine(0, 10)).toBe('ваш 10 ★')
    expect(formatHubStarsActivityLine(120, 10)).toBe('120 ★ в хабе · ваш 10 ★')
  })

  it('exports the stars donation formatters', () => {
    expect(Object.keys(donationFormatters).sort()).toEqual(formatterExports.sort())
  })
})
