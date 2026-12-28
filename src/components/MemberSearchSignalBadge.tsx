import React from 'react'
import {
  resolveMemberSearchSignalPresentation,
  statusBadgeClass,
  statusIconBadgeClass,
} from '../lib/statusStyles'
import type { SearchStatus } from '../lib/types'
import { AppIcon } from './icons/AppIcon'

type MemberSearchSignalBadgeProps = {
  status: SearchStatus | null | undefined
  variant?: 'full' | 'icon'
}

export const MemberSearchSignalBadge: React.FC<MemberSearchSignalBadgeProps> = ({
  status,
  variant = 'icon',
}) => {
  const presentation = resolveMemberSearchSignalPresentation(status)
  if (!presentation) {
    return null
  }

  if (variant === 'icon') {
    return (
      <span
        className={statusIconBadgeClass(presentation.tone)}
        aria-label={presentation.label}
        title={presentation.label}
      >
        <AppIcon name={presentation.icon} size="xs" />
      </span>
    )
  }

  return (
    <span className={statusBadgeClass(presentation.tone)}>
      <AppIcon name={presentation.icon} size="xs" />
      {presentation.label}
    </span>
  )
}
