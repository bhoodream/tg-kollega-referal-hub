import { readMemberHasCvFile } from './memberDirectoryCv'
import { readMemberActiveLabel } from './memberDirectoryMeta'
import { formatDonationRub, formatDonationStars } from './formatDonationTotals'
import type { MemberDetailEntry, MemberDirectoryEntry, SearchStatus } from './types'

export type MemberIdentitySignals = {
  searchStatus: SearchStatus | null | undefined
  hasCvFile: boolean
  hasFeedback: boolean
  hasOpportunities: boolean
  hasContribution: boolean
  hasStarsDonation: boolean
  contributionLabel?: string | null
  starsDonationLabel?: string | null
  inactiveLabel: string | null
}

const readContributionLabel = (rubTotal: number): string | null => {
  if (rubTotal <= 0) {
    return null
  }
  return `Внёс взнос: ${formatDonationRub(rubTotal)}`
}

const readStarsDonationLabel = (starsTotal: number): string | null => {
  if (starsTotal <= 0) {
    return null
  }
  return `Донат: ${formatDonationStars(starsTotal)}`
}

export const readMemberListIdentitySignals = (
  entry: MemberDirectoryEntry,
): MemberIdentitySignals => ({
  searchStatus: entry.profile?.search_status,
  hasCvFile: readMemberHasCvFile(entry),
  hasFeedback: entry.feedbackCount > 0,
  hasOpportunities: entry.publishedOpportunityCount > 0,
  hasContribution: entry.hasDonations,
  hasStarsDonation: false,
  inactiveLabel: readMemberActiveLabel(entry),
})

export const readMemberDetailIdentitySignals = (
  entry: MemberDetailEntry,
): MemberIdentitySignals => {
  const rubTotal = entry.donationMonthRubTotal ?? 0
  const starsTotal = entry.donationMonthStarsTotal ?? 0

  return {
    searchStatus: entry.profile?.search_status,
    hasCvFile: readMemberHasCvFile(entry),
    hasFeedback: entry.feedback.length > 0,
    hasOpportunities: entry.opportunities.length > 0,
    hasContribution: rubTotal > 0,
    hasStarsDonation: starsTotal > 0,
    contributionLabel: readContributionLabel(rubTotal),
    starsDonationLabel: readStarsDonationLabel(starsTotal),
    inactiveLabel: readMemberActiveLabel(entry),
  }
}
