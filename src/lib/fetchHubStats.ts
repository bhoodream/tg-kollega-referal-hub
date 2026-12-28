import { apiFetch } from './apiClient'
import type { HubParticipantStats } from './hubParticipantStats'
import type { DonationTotals } from './formatDonationTotals'

export const fetchHubStats = (): Promise<HubParticipantStats> =>
  apiFetch<HubParticipantStats>('/api/hub/stats')

export const fetchSupportTotals = (): Promise<DonationTotals & { periodLabel: string }> =>
  apiFetch<DonationTotals & { periodLabel: string }>('/api/support/my-totals')
