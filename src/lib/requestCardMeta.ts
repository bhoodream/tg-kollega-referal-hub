import type { TrMember, TrOpportunity, TrReferralRequest } from './types'

const readMemberName = (member: string | TrMember | null | undefined): string | null => {
  if (!member || typeof member === 'string') {
    return null
  }
  return member.display_name?.trim() || null
}

const readCompanyName = (opportunity: TrOpportunity): string | null => {
  const company = opportunity.company
  if (!company) {
    return null
  }
  return typeof company === 'string' ? company : company.name
}

export const readIncomingRequestMeta = (request: TrReferralRequest): string => {
  const profileHeadline =
    typeof request.profile === 'object' && request.profile?.headline
      ? request.profile.headline.trim()
      : null
  const candidateName = readMemberName(request.candidate)
  const isAnonymous =
    typeof request.profile === 'object' && Boolean(request.profile?.is_anonymous)

  if (isAnonymous) {
    return `От: ${profileHeadline ?? 'Кандидат'} (анонимно)`
  }

  const details = [candidateName, profileHeadline].filter(
    (value, index, array): value is string =>
      Boolean(value) && array.indexOf(value) === index,
  )

  return `От: ${details.length ? details.join(' · ') : 'Кандидат'}`
}

export const readOutgoingRequestMeta = (request: TrReferralRequest): string => {
  if (typeof request.opportunity !== 'object') {
    return 'Реф'
  }

  const company = readCompanyName(request.opportunity)
  const referrer = readMemberName(request.opportunity.referrer)
  const parts = [company, referrer ? `реферер: ${referrer}` : null].filter(Boolean)
  return parts.join(' · ') || request.opportunity.title
}
