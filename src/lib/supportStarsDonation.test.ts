import { describe, expect, it } from 'vitest'
import {
  STARS_DONATION_DESCRIPTION_PREFIX,
  resolveStarsDonationDescription,
  resolveStarsDonationTitle,
} from './supportStarsDonation'

describe('supportStarsDonation', () => {
  it('builds stars donation description from hub name', () => {
    expect(resolveStarsDonationDescription('Коллега³')).toBe(
      'Добровольный донат проекту Коллега³',
    )
    expect(STARS_DONATION_DESCRIPTION_PREFIX).toContain('Добровольный донат')
  })

  it('builds stars invoice title', () => {
    expect(resolveStarsDonationTitle('Коллега³')).toBe('Донат: Коллега³')
  })
})
