import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { HubParticipantStats } from '../lib/hubParticipantStats'
import { HomeStatsGrid } from './HomeStatsGrid'

const stats: HubParticipantStats = {
  companiesTotal: 12,
  companiesWithRefs: 4,
  roles: 8,
  skills: 24,
  grades: 5,
  donationsStars: 50,
  myDonationsStars: 10,
  donationPeriodLabel: 'Июль 2026',
  monthlyGoalStars: 250,
  monthlyStarsCollected: 120,
  monthlyStarsPercent: 48,
  breakdown: {
    companies: [],
    roles: [],
    skills: [],
    grades: [],
  },
}

describe('HomeStatsGrid', () => {
  it('hides donation tile when donations are disabled', () => {
    render(
      <HomeStatsGrid
        stats={stats}
        donationsEnabled={false}
        onDonationsPress={() => undefined}
      />,
    )

    expect(screen.queryByText('Поддержка')).toBeNull()
    expect(screen.queryByText('Собрано за Июль 2026: 120 ★ из 250 ★')).toBeNull()
    expect(screen.queryByText('Ваш взнос: 100 ₽')).toBeNull()
  })

  it('shows stars progress and activity when the monthly goal is set', () => {
    render(
      <HomeStatsGrid
        stats={stats}
        donationsEnabled
        onDonationsPress={() => undefined}
      />,
    )

    expect(screen.getByRole('button', { name: /Поддержка/ })).toBeTruthy()
    expect(screen.getByText('Поддержка')).toBeTruthy()
    expect(screen.getByRole('progressbar')).toBeTruthy()
    expect(screen.getByText('Собрано за Июль 2026: 120 ★ из 250 ★')).toBeTruthy()
    expect(screen.getByText('48%')).toBeTruthy()
    expect(screen.getByText('50 ★ в хабе · ваш 10 ★')).toBeTruthy()
    expect(screen.queryByText(/Ваш взнос/)).toBeNull()
    expect(screen.queryByText(/₽/)).toBeNull()
  })

  it('shows only the collected stars line when the monthly goal is zero', () => {
    render(
      <HomeStatsGrid
        stats={{
          ...stats,
          monthlyGoalStars: 0,
          monthlyStarsCollected: 40,
          monthlyStarsPercent: 0,
        }}
        donationsEnabled
        onDonationsPress={() => undefined}
      />,
    )

    expect(screen.getByText('Поддержка')).toBeTruthy()
    expect(screen.getByText('Собрано за Июль 2026: 40 ★')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByText(/из /)).toBeNull()
    expect(screen.getByText('50 ★ в хабе · ваш 10 ★')).toBeTruthy()
  })
})
