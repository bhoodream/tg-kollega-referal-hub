import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SupportProjectCard } from './SupportProjectCard'

const harness = vi.hoisted(() => {
  const donateStars = vi.fn()
  return {
    donateStars,
    support: {
      enabled: true,
      starsEnabled: true,
      starsPresets: [50, 100, 250],
      monthlyGoalStars: 0,
      paymentsMode: 'live' as 'live' | 'preview',
    },
    donation: {
      pendingChannel: null as 'stars' | null,
      pendingAmount: null as number | null,
      isPending: false,
      donateStars,
    },
  }
})

vi.mock('../context/HubConfigContext', () => ({
  useHubConfig: () => ({ support: harness.support }),
}))

vi.mock('../hooks/useSupportDonation', () => ({
  useSupportDonation: () => harness.donation,
}))

const resetHarness = () => {
  harness.support.enabled = true
  harness.support.starsEnabled = true
  harness.support.starsPresets = [50, 100, 250]
  harness.support.monthlyGoalStars = 0
  harness.support.paymentsMode = 'live'
  harness.donation.pendingChannel = null
  harness.donation.pendingAmount = null
  harness.donation.isPending = false
  harness.donateStars.mockReset()
}

describe('SupportProjectCard', () => {
  beforeEach(() => {
    resetHarness()
  })

  it('shows one live Stars block with active presets and no ruble copy', async () => {
    const user = userEvent.setup()

    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июль 2026' }}
        hubStarsTotal={40}
      />,
    )

    expect(screen.getByText('Telegram Stars')).toBeTruthy()
    expect(screen.queryByText('Взнос сообщества')).toBeNull()
    expect(screen.queryByText(/₽/)).toBeNull()
    expect(screen.queryByText(/Демо — без списания/)).toBeNull()

    const preset = screen.getByRole('button', { name: '50' })
    expect(preset).toBeEnabled()
    await user.click(preset)
    expect(harness.donateStars).toHaveBeenCalledWith(50)
  })

  it('shows the preview banner and disables presets', () => {
    harness.support.paymentsMode = 'preview'

    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июль 2026' }}
        hubStarsTotal={40}
      />,
    )

    expect(screen.getByText(/Демо — без списания/)).toBeTruthy()
    expect(screen.getByRole('button', { name: '50' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '100' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '250' })).toBeDisabled()
  })

  it('shows the collected stars line when the monthly goal is zero', () => {
    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июль 2026' }}
        hubStarsTotal={40}
      />,
    )

    expect(screen.getByText('Собрано за Июль 2026: 40 ★')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('shows the community progress bar when the monthly goal is set', () => {
    harness.support.monthlyGoalStars = 250

    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июль 2026' }}
        hubStarsTotal={120}
      />,
    )

    expect(screen.getByRole('progressbar')).toBeTruthy()
    expect(screen.getByText('Собрано за Июль 2026: 120 ★ из 250 ★')).toBeTruthy()
  })

  it('uses the hub period label when personal totals are missing', () => {
    render(
      <SupportProjectCard
        totals={null}
        hubStarsTotal={40}
        hubPeriodLabel="Июль 2026"
      />,
    )

    expect(screen.getByText('Собрано за Июль 2026: 40 ★')).toBeTruthy()
    expect(screen.queryByText('Собрано за : 40 ★')).toBeNull()
  })

  it('prefers the totals period label over the hub period label', () => {
    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июнь 2026' }}
        hubStarsTotal={40}
        hubPeriodLabel="Июль 2026"
      />,
    )

    expect(screen.getByText('Собрано за Июнь 2026: 40 ★')).toBeTruthy()
  })

  it('hides the community line when hub stars are unknown and there is no goal', () => {
    render(
      <SupportProjectCard
        totals={null}
        hubStarsTotal={null}
        hubPeriodLabel="Июль 2026"
      />,
    )

    expect(screen.queryByText(/Собрано за/)).toBeNull()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByText(/0 ★/)).toBeNull()
  })

  it('hides the progress bar when hub stars are unknown and a goal is set', () => {
    harness.support.monthlyGoalStars = 250

    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июль 2026' }}
        hubStarsTotal={null}
      />,
    )

    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByText(/Собрано за/)).toBeNull()
    expect(screen.queryByText(/0%/)).toBeNull()
  })

  it('shows a zero collected line when the hub total is zero', () => {
    render(
      <SupportProjectCard
        totals={{ starsTotal: 0, periodLabel: 'Июль 2026' }}
        hubStarsTotal={0}
      />,
    )

    expect(screen.getByText('Собрано за Июль 2026: 0 ★')).toBeTruthy()
  })

  it('hides the personal line when stars total is zero', () => {
    render(
      <SupportProjectCard
        totals={{ starsTotal: 0, periodLabel: 'Июль 2026' }}
        hubStarsTotal={40}
      />,
    )

    expect(screen.queryByText(/Ваш донат/)).toBeNull()
  })

  it('shows the personal stars line when the member has donated', () => {
    render(
      <SupportProjectCard
        totals={{ starsTotal: 10, periodLabel: 'Июль 2026' }}
        hubStarsTotal={40}
      />,
    )

    expect(screen.getByText('Ваш донат Stars: 10 ★')).toBeTruthy()
  })
})
