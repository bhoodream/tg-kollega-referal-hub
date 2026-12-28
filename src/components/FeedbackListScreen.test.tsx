import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../lib/apiClient'
import type { TrReferralFeedback } from '../lib/types'
import { toast } from './AppToaster'
import { FeedbackDetailScreen } from './FeedbackListScreen'

const queryState = vi.hoisted(() => ({
  data: undefined as TrReferralFeedback | undefined,
  isLoading: false,
  isError: false,
  error: null as Error | null,
  refetch: vi.fn(),
}))

const feedbackFixture = (): TrReferralFeedback => ({
  id: 'fb-1',
  request: 'req-1',
  author: 'member-1',
  author_side: 'referrer',
  rating: 5,
  text: 'Great candidate',
  would_recommend: true,
})

vi.mock('../hooks/useReferralFeedbackQuery', () => ({
  useFeedbackListQuery: () => ({
    data: { items: [] },
    isLoading: false,
    isError: false,
    error: null,
  }),
  useFeedbackDetailQuery: () => queryState,
}))

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ pop: vi.fn(), push: vi.fn() }),
}))

vi.mock('./AppToaster', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}))

describe('FeedbackDetailScreen', () => {
  it('renders EmptyState when the feedback is missing', () => {
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(<FeedbackDetailScreen feedbackId="missing" />)

    const message = screen.getByText('Отзыв не найден')
    expect(message.parentElement).toHaveClass('border-dashed')
    expect(message.parentElement?.querySelector('svg')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Отзыв' })).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('renders EmptyState on 404 even when cached feedback data is present', () => {
    queryState.data = feedbackFixture()
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new ApiClientError('Not found', 404)
    vi.mocked(toast.error).mockClear()

    render(<FeedbackDetailScreen feedbackId="fb-1" />)

    expect(screen.getByText('Отзыв не найден')).toBeInTheDocument()
    expect(screen.queryByText('Great candidate')).toBeNull()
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

    render(<FeedbackDetailScreen feedbackId="fb-1" />)

    expect(screen.getByText(toastMessage)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
    expect(screen.queryByText('Отзыв не найден')).toBeNull()
    expect(toast.error).toHaveBeenCalledWith(toastMessage)
  })

  it.each([
    ['500', new ApiClientError('server down', 500), 'server down'],
    ['network', new Error('network'), 'network'],
    ['timeout', new Error('timeout'), 'timeout'],
  ] as const)(
    'shows ErrorState and toasts on %s load failure even when cached feedback data is present',
    (_label, loadError, toastMessage) => {
      queryState.data = feedbackFixture()
      queryState.isLoading = false
      queryState.isError = true
      queryState.error = loadError
      vi.mocked(toast.error).mockClear()

      render(<FeedbackDetailScreen feedbackId="fb-1" />)

      expect(screen.getByText(toastMessage)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
      expect(screen.queryByText('Great candidate')).toBeNull()
      expect(screen.queryByText('Отзыв не найден')).toBeNull()
      expect(toast.error).toHaveBeenCalledWith(toastMessage)
    },
  )
})
