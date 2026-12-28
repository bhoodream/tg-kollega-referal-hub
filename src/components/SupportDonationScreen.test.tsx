import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SupportDonationScreen } from './SupportDonationScreen'

const queries = vi.hoisted(() => ({
  totals: {
    data: undefined as { starsTotal: number; periodLabel: string } | undefined,
    isLoading: false,
  },
  hubStats: {
    data: undefined as { monthlyStarsCollected: number; donationPeriodLabel: string } | undefined,
    isLoading: false,
  },
}))

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ pop: vi.fn() }),
}))

vi.mock('../hooks/useSupportTotalsQuery', () => ({
  useSupportTotalsQuery: () => queries.totals,
}))

vi.mock('../hooks/useHubStatsQuery', () => ({
  useHubStatsQuery: () => queries.hubStats,
}))

vi.mock('../context/HubConfigContext', () => ({
  useHubConfig: () => ({
    support: {
      enabled: true,
      starsEnabled: true,
      starsPresets: [50],
      monthlyGoalStars: 0,
      paymentsMode: 'live' as const,
    },
  }),
}))

vi.mock('../hooks/useSupportDonation', () => ({
  useSupportDonation: () => ({
    pendingChannel: null,
    pendingAmount: null,
    isPending: false,
    donateStars: vi.fn(),
  }),
}))

describe('SupportDonationScreen', () => {
  beforeEach(() => {
    queries.totals.data = undefined
    queries.totals.isLoading = false
    queries.hubStats.data = undefined
    queries.hubStats.isLoading = false
  })

  it('uses the hub donation period when personal totals are empty', () => {
    queries.hubStats.data = {
      monthlyStarsCollected: 40,
      donationPeriodLabel: 'Июль 2026',
    }

    render(<SupportDonationScreen />)

    expect(screen.getByText('Собрано за Июль 2026: 40 ★')).toBeTruthy()
    expect(screen.queryByText('Собрано за : 40 ★')).toBeNull()
  })

  it('hides the community block when hub stats failed after load', () => {
    queries.totals.data = { starsTotal: 10, periodLabel: 'Июль 2026' }

    render(<SupportDonationScreen />)

    expect(screen.queryByText(/Собрано за/)).toBeNull()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByText(/: 0 ★/)).toBeNull()
  })
})
