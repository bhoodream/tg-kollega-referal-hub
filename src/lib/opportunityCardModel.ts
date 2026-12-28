import type { OpportunityMatchedFields } from './opportunityMatch'
import type { OpportunityStatus, ReferralRequestStatus, TrOpportunity } from './types'

export type OpportunityCard = TrOpportunity & {
  isOwner?: boolean
  matchScore?: number
  matchedFields?: OpportunityMatchedFields
  matchedSkillIds?: string[]
  myRequestStatus?: ReferralRequestStatus | null
}

export const readOpportunityCompanyName = (
  opportunity: Pick<TrOpportunity, 'company'>,
): string => {
  const company = opportunity.company
  if (!company) {
    return '—'
  }
  return typeof company === 'string' ? company : company.name
}

export const OPPORTUNITY_STATUSES = ['draft', 'published', 'archived'] as const satisfies readonly OpportunityStatus[]
