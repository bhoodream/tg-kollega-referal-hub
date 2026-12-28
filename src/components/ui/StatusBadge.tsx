import React from 'react'
import { resolveStatusBadgePresentation, statusBadgeClass, statusIconBadgeClass } from '../../lib/statusStyles'
import type { OpportunityStatus, ReferralRequestStatus } from '../../lib/types'
import { AppIcon } from '../icons/AppIcon'

type StatusBadgeProps = {
  kind: 'opportunity' | 'request'
  status: OpportunityStatus | ReferralRequestStatus
  label?: string
  variant?: 'full' | 'icon'
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  kind,
  status,
  label,
  variant = 'full',
}) => {
  const { tone, icon, label: defaultLabel } = resolveStatusBadgePresentation(kind, status)
  const resolvedLabel = label ?? defaultLabel

  if (variant === 'icon') {
    return (
      <span className={statusIconBadgeClass(tone)} aria-label={resolvedLabel} title={resolvedLabel}>
        <AppIcon name={icon} size="xs" />
      </span>
    )
  }

  return (
    <span className={statusBadgeClass(tone)}>
      <AppIcon name={icon} size="xs" />
      {resolvedLabel}
    </span>
  )
}
