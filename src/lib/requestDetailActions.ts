import { getAllowedTransitions, resolveRequestActor, type RequestActor } from './referralRequestFsm'
import { resolveRelationId } from './relationId'
import { INCOMING_REQUEST_ACTIONS, type RequestActionConfig } from './statusStyles'
import type { ReferralRequestStatus, TrReferralRequest } from './types'

export type RequestDetailOutgoingActions = {
  canComplete: boolean
  canWithdraw: boolean
}

export type RequestDetailActions = {
  actor: RequestActor | null
  incomingActions: RequestActionConfig[]
  outgoing: RequestDetailOutgoingActions
}

export const resolveRequestActorFromRequest = (
  memberId: string,
  request: TrReferralRequest,
): RequestActor | null => {
  const candidateId = resolveRelationId(request.candidate)
  const referrerId =
    typeof request.opportunity === 'object'
      ? resolveRelationId(request.opportunity.referrer)
      : null

  if (!referrerId || !candidateId) {
    return null
  }

  return resolveRequestActor(memberId, referrerId, candidateId)
}

export const readRequestDetailActions = (
  memberId: string,
  request: TrReferralRequest,
): RequestDetailActions => {
  const actor = resolveRequestActorFromRequest(memberId, request)
  const allowedTransitions = new Set<ReferralRequestStatus>(
    actor ? getAllowedTransitions(request.status, actor) : [],
  )

  if (actor === 'referrer') {
    return {
      actor,
      incomingActions: INCOMING_REQUEST_ACTIONS.filter((action) =>
        allowedTransitions.has(action.status),
      ),
      outgoing: { canComplete: false, canWithdraw: false },
    }
  }

  if (actor === 'candidate') {
    return {
      actor,
      incomingActions: [],
      outgoing: {
        canComplete: allowedTransitions.has('completed'),
        canWithdraw: allowedTransitions.has('withdrawn'),
      },
    }
  }

  return {
    actor: null,
    incomingActions: [],
    outgoing: { canComplete: false, canWithdraw: false },
  }
}
