import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DonationHeaderCta } from './DonationHeaderCta'

const support = vi.hoisted(() => ({
  enabled: true,
  starsEnabled: true,
  starsPresets: [50, 100, 250],
  monthlyGoalStars: 0,
  paymentsMode: 'live' as 'live' | 'preview',
}))

vi.mock('../context/HubConfigContext', () => ({
  useHubConfig: () => ({ support }),
}))

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ push: vi.fn() }),
}))

describe('DonationHeaderCta', () => {
  beforeEach(() => {
    support.enabled = true
  })

  it('exposes the support button', () => {
    render(<DonationHeaderCta />)

    expect(screen.getByRole('button', { name: 'Поддержать хаб' })).toBeTruthy()
  })

  it('renders nothing when support is disabled', () => {
    support.enabled = false

    const { container } = render(<DonationHeaderCta />)

    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole('button', { name: 'Поддержать хаб' })).toBeNull()
  })
})
