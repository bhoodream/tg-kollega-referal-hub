import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'

export const createTestQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  })

export const renderWithQuery = (ui: React.ReactElement, client = createTestQueryClient()) => ({
  client,
  ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>),
})
