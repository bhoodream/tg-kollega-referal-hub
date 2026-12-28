import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { HubConfigContext } from '../context/HubConfigContext'
import { ApiClientError } from '../lib/apiClient'
import {
  getDefaultHubPublicPolicies,
  getDefaultSupportPublicConfig,
  type HubPublicConfig,
} from '../lib/hubConfig'
import { openExternalLink } from '../lib/telegramChrome'
import type { MemberDetailEntry } from '../lib/types'
import { toast } from './AppToaster'
import { MemberDetailScreen } from './MemberDetailScreen'

const queryState = vi.hoisted(() => ({
  data: undefined as MemberDetailEntry | undefined,
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: vi.fn(),
}))

vi.mock('../hooks/useMemberDetailQuery', () => ({
  useMemberDetailQuery: () => queryState,
}))

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ pop: vi.fn(), push: vi.fn() }),
}))

vi.mock('../context/AppSessionContext', () => ({
  useAppSession: () => ({ session: null }),
}))

vi.mock('./AppToaster', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}))

vi.mock('../lib/telegramChrome', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/telegramChrome')>()
  return { ...actual, openExternalLink: vi.fn() }
})

const hubConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
  allowedCvHosts: ['hh.ru', 'linkedin.com'],
}

const entryWithCv = (cvUrl: string, experienceYears?: number): MemberDetailEntry => ({
  member: {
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
  photoUrl: null,
  hasCvFile: true,
  feedbackCount: 0,
  publishedOpportunityCount: 0,
  hasDonations: false,
  opportunities: [],
  feedback: [],
})

const renderScreen = (cvUrl: string, experienceYears?: number) => {
  queryState.data = entryWithCv(cvUrl, experienceYears)
  queryState.isLoading = false
  queryState.isError = false
  queryState.error = null

  return render(
    <HubConfigContext.Provider value={hubConfig}>
      <MemberDetailScreen memberId="member-1" />
    </HubConfigContext.Provider>,
  )
}

describe('MemberDetailScreen', () => {
  it('shows an open-cv button for an allowlisted host without the raw url', async () => {
    const user = userEvent.setup()
    renderScreen('https://hh.ru/resume/ada')

    const openCvButton = screen.getByRole('button', { name: 'Открыть резюме' })
    expect(openCvButton).toBeInTheDocument()
    expect(screen.queryByText('https://hh.ru/resume/ada')).toBeNull()

    await user.click(openCvButton)
    expect(openExternalLink).toHaveBeenCalledWith('https://hh.ru/resume/ada')
  })

  it('does not show a clickable cv link when the host is outside the allowlist', () => {
    renderScreen('https://evil.example/phish')

    expect(screen.queryByRole('button', { name: 'Открыть резюме' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'https://evil.example/phish' })).toBeNull()
    expect(screen.queryByText('https://evil.example/phish')).toBeNull()
  })

  it('declines experience years as год for one year', () => {
    renderScreen('https://hh.ru/resume/ada', 1)

    expect(screen.getByText('1 год')).toBeInTheDocument()
  })

  it('renders EmptyState when the member is missing', () => {
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <MemberDetailScreen memberId="missing" />
      </HubConfigContext.Provider>,
    )

    const message = screen.getByText('Участник не найден')
    expect(message.parentElement).toHaveClass('border-dashed')
    expect(message.parentElement?.querySelector('svg')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Участник' })).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('renders EmptyState on 404 even when cached member data is present', () => {
    queryState.data = entryWithCv('https://hh.ru/resume/ada')
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <MemberDetailScreen memberId="member-1" />
      </HubConfigContext.Provider>,
    )

    expect(screen.getByText('Участник не найден')).toBeInTheDocument()
    expect(screen.queryByText('Ada')).toBeNull()
    expect(screen.queryByText('Backend engineer')).toBeNull()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it.each([
    ['500', new ApiClientError('server down', 500), 'server down'],
    ['network', new Error('network'), 'network'],
    ['timeout', new Error('timeout'), 'timeout'],
  ] as const)('shows ErrorState and toasts on %s load failure', (_label, loadError, toastMessage) => {
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = loadError
    vi.mocked(toast.error).mockClear()

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <MemberDetailScreen memberId="member-1" />
      </HubConfigContext.Provider>,
    )

    expect(screen.getByText(toastMessage)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
    expect(screen.queryByText('Участник не найден')).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(toastMessage)
  })

  it.each([
    ['500', new ApiClientError('server down', 500), 'server down'],
    ['network', new Error('network'), 'network'],
    ['timeout', new Error('timeout'), 'timeout'],
  ] as const)(
    'shows ErrorState and toasts on %s load failure even when cached member data is present',
    (_label, loadError, toastMessage) => {
      queryState.data = entryWithCv('https://hh.ru/resume/ada')
      queryState.isLoading = false
      queryState.isError = true
      queryState.error = loadError
      vi.mocked(toast.error).mockClear()

      render(
        <HubConfigContext.Provider value={hubConfig}>
          <MemberDetailScreen memberId="member-1" />
        </HubConfigContext.Provider>,
      )

      expect(screen.getByText(toastMessage)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
      expect(screen.queryByText('Ada')).toBeNull()
      expect(screen.queryByText('Backend engineer')).toBeNull()
      expect(screen.queryByText('Участник не найден')).toBeNull()
      expect(toast.error).toHaveBeenCalledWith(toastMessage)
    },
  )
})
