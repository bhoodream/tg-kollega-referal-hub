import { describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useOpportunityMutations } from './useOpportunityMutations'
import { queryKeys } from '../lib/queryKeys'

vi.mock('../lib/fetchOpportunities', () => ({
  createOpportunityRequest: vi.fn(),
  updateOpportunityRequest: vi.fn().mockResolvedValue({ id: '1', title: 'Updated' }),
  deleteOpportunityRequest: vi.fn(),
}))

const createWrapper = (client: QueryClient) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client }, children)
  }

describe('useOpportunityMutations', () => {
  it('invalidates opportunity queries after update', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')

    const { result } = renderHook(() => useOpportunityMutations(), {
      wrapper: createWrapper(client),
    })

    await result.current.updateMutation.mutateAsync({
      id: '1',
      body: {
        title: 'Updated',
        companyId: '2',
        roleId: null,
        gradeId: null,
        locationId: null,
        workFormatId: null,
        skillIds: [],
        referralBonus: '',
        interviewNotes: '',
        vacancyUrl: '',
        status: 'published',
      },
    })

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.opportunities.all })
    })
    expect(client.getQueryData(queryKeys.opportunities.detail('1', 'referrer'))).toEqual({
      id: '1',
      title: 'Updated',
    })
  })
})
