import React from 'react'
import { matchBadgeClass } from '../lib/statusStyles'
import { formatMatchCount } from '../lib/uiLabels'
import { AppIcon } from './icons/AppIcon'

type OpportunityMatchHighlightProps = {
  matchScore: number
  variant?: 'compact' | 'full'
}

export const OpportunityMatchHighlight: React.FC<OpportunityMatchHighlightProps> = ({
  matchScore,
  variant = 'compact',
}) => {
  if (!matchScore) {
    return null
  }

  const label = formatMatchCount(matchScore)

  return (
    <span className={matchBadgeClass()} aria-label={label}>
      <AppIcon name="Sparkles" size="xs" />
      {variant === 'full' ? (
        <span>{label}</span>
      ) : (
        <span className="tabular-nums">{matchScore}</span>
      )}
    </span>
  )
}
