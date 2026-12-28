import { apiFetch } from './apiClient'
import { MAX_LIST_FETCH, type PaginatedResult } from './listPagination'
import type { OpportunityCard } from './opportunityCardModel'

export type OpportunityListMode = 'mine' | 'match'

export const fetchOpportunitiesList = async (
  mode: OpportunityListMode,
): Promise<PaginatedResult<OpportunityCard>> => {
  const query = mode === 'mine' ? 'mine=true' : 'match=true'
  return apiFetch<PaginatedResult<OpportunityCard>>(
    `/api/opportunities?${query}&page=1&pageSize=${MAX_LIST_FETCH}`,
  )
}

export const fetchOpportunityById = async (id: string): Promise<OpportunityCard | null> => {
  const data = await apiFetch<{ item: OpportunityCard }>(
    `/api/opportunities?id=${encodeURIComponent(id)}`,
  )
  return data.item ?? null
}

export type OpportunityMutationBody = {
  title: string
  companyId: string
  roleId: string | null
  gradeId: string | null
  locationId: string | null
  workFormatId: string | null
  skillIds: string[]
  referralBonus: string
  interviewNotes: string
  vacancyUrl: string
  status: 'draft' | 'published' | 'archived'
}

export const createOpportunityRequest = async (body: OpportunityMutationBody) => {
  const data = await apiFetch<{ item: OpportunityCard }>('/api/opportunities', {
    method: 'POST',
    body,
  })
  return data.item
}

export const updateOpportunityRequest = async (id: string, body: OpportunityMutationBody) => {
  const data = await apiFetch<{ item: OpportunityCard }>(
    `/api/opportunities?id=${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body,
    },
  )
  return data.item
}

export const deleteOpportunityRequest = async (id: string) => {
  await apiFetch(`/api/opportunities?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
