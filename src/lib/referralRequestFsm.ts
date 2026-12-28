import type { ReferralRequestStatus } from './types'
import { PolicyViolationError } from './hubPolicies'

export type RequestActor = 'referrer' | 'candidate'

const REFERRER_TRANSITIONS: Record<ReferralRequestStatus, ReferralRequestStatus[]> = {
  new: ['seen', 'rejected'],
  seen: ['referred', 'rejected'],
  referred: ['completed', 'rejected'],
  rejected: [],
  completed: [],
  withdrawn: [],
}

const CANDIDATE_TRANSITIONS: Record<ReferralRequestStatus, ReferralRequestStatus[]> = {
  new: ['withdrawn'],
  seen: ['withdrawn'],
  referred: ['completed', 'withdrawn'],
  rejected: [],
  completed: [],
  withdrawn: [],
}

export const getAllowedTransitions = (
  from: ReferralRequestStatus,
  actor: RequestActor,
): ReferralRequestStatus[] =>
  actor === 'referrer' ? REFERRER_TRANSITIONS[from] : CANDIDATE_TRANSITIONS[from]

export const canTransition = (
  from: ReferralRequestStatus,
  to: ReferralRequestStatus,
  actor: RequestActor,
): boolean => {
  if (from === to) {
    return true
  }

  return getAllowedTransitions(from, actor).includes(to)
}

export const assertTransition = (
  from: ReferralRequestStatus,
  to: ReferralRequestStatus,
  actor: RequestActor,
): void => {
  if (from === to) {
    return
  }

  if (!canTransition(from, to, actor)) {
    throw new PolicyViolationError(`Cannot change request status from ${from} to ${to}`)
  }
}

import { sameRelationId } from './relationId'

export const resolveRequestActor = (
  memberId: string | number,
  referrerId: string,
  candidateId: string,
): RequestActor | null => {
  if (sameRelationId(memberId, referrerId)) {
    return 'referrer'
  }
  if (sameRelationId(memberId, candidateId)) {
    return 'candidate'
  }
  return null
}
