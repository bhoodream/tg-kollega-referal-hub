import type { TrMember, TrReferralFeedback, TrReferralRequest } from './types'
import { REFERRAL_REQUEST_STATUS_LABELS } from './uiLabels'
import {
  relationIdSet,
  resolveRelationId,
  sameRelationId,
} from './relationId'

const ELIGIBLE_FEEDBACK_STATUSES = new Set<TrReferralRequest['status']>(['referred', 'completed'])

const readMemberName = (member: string | TrMember | null | undefined): string | null => {
  if (!member || typeof member === 'string') {
    return null
  }
  return member.display_name?.trim() || null
}

const readRequestTitle = (request: TrReferralRequest): string => {
  if (typeof request.opportunity === 'object') {
    return request.opportunity.title
  }
  return 'Заявка'
}

export const readFeedbackRequestTitle = (request: TrReferralFeedback['request']): string => {
  if (typeof request !== 'object') {
    return 'Заявка'
  }
  return readRequestTitle(request)
}

export const readFeedbackCounterpartyName = (feedback: TrReferralFeedback): string => {
  const request = feedback.request
  if (typeof request !== 'object') {
    return 'Участник'
  }

  if (feedback.author_side === 'referrer') {
    return readMemberName(request.candidate) ?? 'Кандидат'
  }

  if (typeof request.opportunity === 'object') {
    return readMemberName(request.opportunity.referrer) ?? 'Реферер'
  }

  return 'Участник'
}

export const readFeedbackAuthorName = (feedback: TrReferralFeedback): string => {
  return readMemberName(feedback.author) ?? 'Участник'
}

export const readAuthoredFeedbackMeta = (feedback: TrReferralFeedback): string => {
  return `Кому: ${readFeedbackCounterpartyName(feedback)}`
}

export const readAboutMeFeedbackMeta = (feedback: TrReferralFeedback): string => {
  return `От: ${readFeedbackAuthorName(feedback)}`
}

export const collectReviewedRequestIds = (feedback: TrReferralFeedback[]): string[] =>
  feedback
    .map((item) => resolveRelationId(item.request))
    .filter((id): id is string => Boolean(id))

export const filterEligibleFeedbackRequests = (
  requests: { incoming: TrReferralRequest[]; outgoing: TrReferralRequest[] },
  reviewedRequestIds: Iterable<string | number>,
): TrReferralRequest[] => {
  const reviewed = relationIdSet(reviewedRequestIds)

  return [...requests.incoming, ...requests.outgoing].filter((request) => {
    const requestId = resolveRelationId(request.id)
    return (
      ELIGIBLE_FEEDBACK_STATUSES.has(request.status) &&
      requestId !== null &&
      !reviewed.has(requestId)
    )
  })
}

export const pickEligibleRequestId = (
  eligible: TrReferralRequest[],
  currentId?: string | number,
): string => {
  if (currentId) {
    const current = eligible.find((request) => sameRelationId(request.id, currentId))
    if (current) {
      return resolveRelationId(current.id) ?? ''
    }
  }
  return resolveRelationId(eligible[0]?.id) ?? ''
}

export const readEligibleRequestOptionLabel = (
  request: TrReferralRequest,
  viewerId: string,
): string => {
  const title = readRequestTitle(request)
  const status = REFERRAL_REQUEST_STATUS_LABELS[request.status]
  const referrerId =
    typeof request.opportunity === 'object'
      ? resolveRelationId(request.opportunity.referrer)
      : null
  const candidateId = resolveRelationId(request.candidate)

  let viewerRole = ''
  let counterparty = 'Участник'
  if (sameRelationId(viewerId, referrerId)) {
    viewerRole = 'вы реферер'
    counterparty = readMemberName(request.candidate) ?? 'Кандидат'
  } else if (sameRelationId(viewerId, candidateId)) {
    viewerRole = 'вы соискатель'
    counterparty =
      typeof request.opportunity === 'object'
        ? readMemberName(request.opportunity.referrer) ?? 'Реферер'
        : 'Реферер'
  }

  return `${title} · ${viewerRole} · ${counterparty} (${status})`
}
