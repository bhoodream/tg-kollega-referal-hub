import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../lib/apiClient'
import type { TrReferralRequest } from '../lib/types'
import { toast } from './AppToaster'
import { RequestDetailScreen } from './RequestDetailScreen'

const queryState = vi.hoisted(() => ({
  data: undefined as TrReferralRequest | undefined,
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: vi.fn(),
}))

const requestFixture = (): TrReferralRequest => ({
  id: 'req-1',
  opportunity: {
    id: 'opp-1',
    referrer: 'member-2',
    company: { id: 'company-1', name: 'Acme' },
    title: 'Backend role',
    status: 'published',
  },
  candidate: 'member-1',
  profile: 'profile-1',
  status: 'new',
})

vi.mock('../hooks/useReferralRequestsQuery', () => ({
  useReferralRequestDetailQuery: () => queryState,
}))

vi.mock('../hooks/useReferralRequestMutations', () => ({
  useReferralRequestMutations: () => ({
    updateStatusMutation: { isPending: false, mutateAsync: vi.fn() },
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

describe('RequestDetailScreen', () => {
  it('renders EmptyState when the request is missing', () => {
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(<RequestDetailScreen requestId="missing" direction="outgoing" />)

    const message = screen.getByText('Заявка не найдена')
    expect(message.parentElement).toHaveClass('border-dashed')
    expect(message.parentElement?.querySelector('svg')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Заявка' })).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('renders EmptyState on 404 even when cached request data is present', () => {
    queryState.data = requestFixture()
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(<RequestDetailScreen requestId="req-1" direction="outgoing" />)

    expect(screen.getByText('Заявка не найдена')).toBeInTheDocument()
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

    render(<RequestDetailScreen requestId="req-1" direction="outgoing" />)

    expect(screen.getByText(toastMessage)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
    expect(screen.queryByText('Заявка не найдена')).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(toastMessage)
  })

  it.each([
    ['500', new ApiClientError('server down', 500), 'server down'],
    ['network', new Error('network'), 'network'],
    ['timeout', new Error('timeout'), 'timeout'],
  ] as const)(
    'shows ErrorState and toasts on %s load failure even when cached request data is present',
    (_label, loadError, toastMessage) => {
      queryState.data = requestFixture()
      queryState.isLoading = false
      queryState.isError = true
      queryState.error = loadError
      vi.mocked(toast.error).mockClear()

      render(<RequestDetailScreen requestId="req-1" direction="outgoing" />)

      expect(screen.getByText(toastMessage)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
      expect(screen.queryByText('Backend role')).toBeNull()
      expect(screen.queryByText('Заявка не найдена')).toBeNull()
      expect(toast.error).toHaveBeenCalledWith(toastMessage)
    },
  )
})
