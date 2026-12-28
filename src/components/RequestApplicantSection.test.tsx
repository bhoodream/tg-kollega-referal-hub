import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HubConfigContext } from '../context/HubConfigContext'
import {
  getDefaultHubPublicPolicies,
  getDefaultSupportPublicConfig,
  type HubPublicConfig,
} from '../lib/hubConfig'
import type { TrReferralRequest } from '../lib/types'
import { RequestApplicantSection } from './RequestApplicantSection'

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ push: vi.fn() }),
}))

const hubConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
  allowedCvHosts: ['hh.ru', 'linkedin.com'],
}

const requestWithCv = (cvUrl: string, experienceYears?: number): TrReferralRequest => ({
  id: 'req-1',
  opportunity: 'opp-1',
  candidate: {
    id: 'member-1',
    telegram_id: 1,
    display_name: 'Ada',
    role: 'candidate',
  },
  profile: {
    id: 'profile-1',
    member: 'member-1',
    headline: 'Backend engineer',
    cv_url: cvUrl,
    experience_years: experienceYears,
  },
  status: 'new',
})

const renderSection = (cvUrl: string, experienceYears?: number) =>
  render(
    <HubConfigContext.Provider value={hubConfig}>
      <RequestApplicantSection request={requestWithCv(cvUrl, experienceYears)} />
    </HubConfigContext.Provider>,
  )

describe('RequestApplicantSection', () => {
  it('shows the cv button for an allowlisted host', () => {
    renderSection('https://hh.ru/resume/ada')

    expect(screen.getByRole('button', { name: 'Открыть резюме' })).toBeInTheDocument()
  })

  it('hides the cv button when the host is outside the allowlist', () => {
    renderSection('https://evil.example/phish')

    expect(screen.queryByRole('button', { name: 'Открыть резюме' })).toBeNull()
  })

  it('declines experience years as год for one year', () => {
    renderSection('https://hh.ru/resume/ada', 1)

    expect(screen.getByText('1 год')).toBeInTheDocument()
  })

  it('declines experience years as лет for several years', () => {
    renderSection('https://hh.ru/resume/ada', 5)

    expect(screen.getByText('5 лет')).toBeInTheDocument()
  })
})
