import React from 'react'
import { resolveMemberSearchSignalPresentation } from '../lib/statusStyles'
import type { SearchStatus } from '../lib/types'
import { AppHeaderBadge } from './ui/AppHeaderBadge'
import { MemberSearchSignalBadge } from './MemberSearchSignalBadge'

export type MemberIdentityBadgesProps = {
  variant: 'list' | 'detail'
  searchStatus: SearchStatus | null | undefined
  hasCvFile: boolean
  hasFeedback: boolean
  hasOpportunities: boolean
  hasContribution: boolean
  hasStarsDonation: boolean
  contributionLabel?: string | null
  starsDonationLabel?: string | null
  inactiveLabel: string | null
  className?: string
}

export const MemberIdentityBadges: React.FC<MemberIdentityBadgesProps> = ({
  variant,
  searchStatus,
  hasCvFile,
  hasFeedback,
  hasOpportunities,
  hasContribution,
  hasStarsDonation,
  contributionLabel,
  starsDonationLabel,
  inactiveLabel,
  className,
}) => {
  const hasSearchSignal = Boolean(resolveMemberSearchSignalPresentation(searchStatus))

  if (
    !hasCvFile &&
    !hasFeedback &&
    !hasSearchSignal &&
    !inactiveLabel &&
    !hasOpportunities &&
    !hasContribution &&
    !hasStarsDonation
  ) {
    return null
  }

  const isList = variant === 'list'
  const badgeVariant = isList ? 'icon' : 'pill'
  const badgeSize = isList ? 'list' : 'chrome'
  const containerClassName = [
    isList ? 'flex items-center gap-1' : 'mt-2 flex flex-wrap gap-1.5',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={containerClassName}>
      {hasCvFile ? (
        <AppHeaderBadge
          label="Резюме"
          tone="muted"
          icon="FileText"
          variant={badgeVariant}
          size={badgeSize}
        />
      ) : null}
      {hasFeedback ? (
        <AppHeaderBadge
          label="Отзывы"
          tone="muted"
          icon="MessageSquare"
          variant={badgeVariant}
          size={badgeSize}
        />
      ) : null}
      {hasOpportunities ? (
        <AppHeaderBadge
          label="Рефы"
          tone="muted"
          icon="Briefcase"
          variant={badgeVariant}
          size={badgeSize}
        />
      ) : null}
      {hasContribution ? (
        <AppHeaderBadge
          label={contributionLabel ?? 'Внёс взнос'}
          tone="support"
          icon="Coins"
          variant={badgeVariant}
          size={badgeSize}
        />
      ) : null}
      {hasStarsDonation ? (
        <AppHeaderBadge
          label={starsDonationLabel ?? 'Донат Stars'}
          tone="stars"
          icon="Star"
          variant={badgeVariant}
          size={badgeSize}
        />
      ) : null}
      <MemberSearchSignalBadge
        status={searchStatus}
        variant={isList ? 'icon' : 'full'}
      />
      {inactiveLabel ? (
        <AppHeaderBadge
          label={inactiveLabel}
          tone="muted"
          icon="Ban"
          variant={badgeVariant}
          size={badgeSize}
        />
      ) : null}
    </div>
  )
}
