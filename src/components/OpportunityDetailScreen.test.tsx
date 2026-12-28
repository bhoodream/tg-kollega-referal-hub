import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HubConfigContext } from '../context/HubConfigContext'
import { ApiClientError } from '../lib/apiClient'
import {
  getDefaultHubPublicPolicies,
  getDefaultSupportPublicConfig,
  type HubPublicConfig,
} from '../lib/hubConfig'
import { EMPTY_MATCHED_FIELDS } from '../lib/opportunityMatch'
import type { OpportunityDetailForViewer } from '../lib/opportunityDetailService'
import { toast } from './AppToaster'
import { OpportunityDetailScreen } from './OpportunityDetailScreen'

const queryState = vi.hoisted(() => ({
  data: undefined as OpportunityDetailForViewer | undefined,
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: vi.fn(),
}))

const opportunityFixture = (): OpportunityDetailForViewer => ({
  id: 'opp-1',
  referrer: 'member-2',
  company: { id: 'company-1', name: 'Acme' },
  title: 'Backend role',
  status: 'published',
  isOwner: false,
  matchScore: 0,
  matchedFields: EMPTY_MATCHED_FIELDS,
  matchedSkillIds: [],
  myRequestStatus: null,
})

vi.mock('../hooks/useOpportunityDetailQuery', () => ({
  useOpportunityDetailQuery: () => queryState,
}))

vi.mock('../hooks/useOpportunityMutations', () => ({
  useOpportunityMutations: () => ({
    deleteMutation: { isPending: false, mutateAsync: vi.fn() },
  }),
}))

vi.mock('../hooks/useReferralRequestMutations', () => ({
  useReferralRequestMutations: () => ({
    createMutation: { isPending: false, mutateAsync: vi.fn() },
  }),
}))

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ pop: vi.fn(), push: vi.fn(), reset: vi.fn() }),
}))

vi.mock('../context/AppSessionContext', () => ({
  useAppSession: () => ({ session: null }),
}))

vi.mock('./AppToaster', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}))

const hubConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
}

describe('OpportunityDetailScreen', () => {
  it('renders EmptyState when the opportunity is missing', () => {
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <OpportunityDetailScreen opportunityId="missing" perspective="candidate" />
      </HubConfigContext.Provider>,
    )

    const message = screen.getByText('Реф не найден')
    expect(message.parentElement).toHaveClass('border-dashed')
    expect(message.parentElement?.querySelector('svg')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Реф' })).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('renders EmptyState on 404 even when cached opportunity data is present', () => {
    queryState.data = opportunityFixture()
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <OpportunityDetailScreen opportunityId="opp-1" perspective="candidate" />
      </HubConfigContext.Provider>,
    )

    expect(screen.getByText('Реф не найден')).toBeInTheDocument()
    expect(screen.queryByText('Backend role')).toBeNull()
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
        <OpportunityDetailScreen opportunityId="opp-1" perspective="candidate" />
      </HubConfigContext.Provider>,
    )

    expect(screen.getByText(toastMessage)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
    expect(screen.queryByText('Реф не найден')).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(toastMessage)
  })

  it.each([
    ['500', new ApiClientError('server down', 500), 'server down'],
    ['network', new Error('network'), 'network'],
    ['timeout', new Error('timeout'), 'timeout'],
  ] as const)(
    'shows ErrorState and toasts on %s load failure even when cached opportunity data is present',
    (_label, loadError, toastMessage) => {
      queryState.data = opportunityFixture()
      queryState.isLoading = false
      queryState.isError = true
      queryState.error = loadError
      vi.mocked(toast.error).mockClear()

      render(
        <HubConfigContext.Provider value={hubConfig}>
          <OpportunityDetailScreen opportunityId="opp-1" perspective="candidate" />
        </HubConfigContext.Provider>,
      )

      expect(screen.getByText(toastMessage)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
      expect(screen.queryByText('Backend role')).toBeNull()
      expect(screen.queryByText('Реф не найден')).toBeNull()
      expect(toast.error).toHaveBeenCalledWith(toastMessage)
    },
  )
})
