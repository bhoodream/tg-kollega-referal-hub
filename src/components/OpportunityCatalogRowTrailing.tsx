import React from 'react'
import { canSendReferralRequest } from '../lib/constants'
import type { OpportunityCard } from '../lib/opportunityCardModel'
import type { ReferralRequestStatus } from '../lib/types'
import { OPPORTUNITY_MY_REQUEST_BADGE_LABELS } from '../lib/uiLabels'
import { OpportunityMatchHighlight } from './OpportunityMatchHighlight'
import { StatusBadge } from './ui/StatusBadge'

type OpportunityCatalogRowTrailingProps = {
  item: OpportunityCard
  hasMatchingData: boolean
}

export const OpportunityCatalogRowTrailing: React.FC<OpportunityCatalogRowTrailingProps> = ({
  item,
  hasMatchingData,
}) => {
  const requestStatus: Exclude<ReferralRequestStatus, 'withdrawn'> | null =
    item.myRequestStatus && item.myRequestStatus !== 'withdrawn' ? item.myRequestStatus : null
  const needsProfileHint =
    canSendReferralRequest(item.myRequestStatus) && !hasMatchingData

  if (!item.matchScore && !requestStatus && !needsProfileHint) {
    return null
  }

  return (
    <div className="flex items-center gap-1">
      {item.matchScore ? <OpportunityMatchHighlight matchScore={item.matchScore} /> : null}
      {requestStatus ? (
        <StatusBadge
          kind="request"
          status={requestStatus}
          label={OPPORTUNITY_MY_REQUEST_BADGE_LABELS[requestStatus]}
          variant="icon"
        />
      ) : needsProfileHint ? (
        <span className="text-[10px] text-warning">Нужен профиль</span>
      ) : null}
    </div>
  )
}
