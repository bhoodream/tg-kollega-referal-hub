import React from 'react'
import type { AppIconName } from '../../lib/appIconName'
import {
  headerBadgeClass,
  headerIconBadgeClass,
  modeBarBadgeClass,
  statusIconBadgeClass,
  type StatusBadgeTone,
} from '../../lib/statusStyles'
import { AppIcon } from '../icons/AppIcon'

export type AppHeaderBadgeProps = {
  label: string
  tone?: StatusBadgeTone
  icon?: AppIconName
  className?: string
  variant?: 'pill' | 'icon' | 'panel'
  size?: 'chrome' | 'list'
}

export const AppHeaderBadge: React.FC<AppHeaderBadgeProps> = ({
  label,
  tone = 'accent',
  icon,
  className,
  variant = 'pill',
  size = 'chrome',
}) => {
  if (variant === 'icon') {
    const iconBadgeClass = size === 'list' ? statusIconBadgeClass(tone) : headerIconBadgeClass(tone)

    return (
      <span
        className={[iconBadgeClass, className].filter(Boolean).join(' ')}
        aria-label={label}
        title={label}
      >
        {icon ? (
          <AppIcon
            name={icon}
            size={size === 'list' ? 'xs' : 'sm'}
            className={
              size === 'list'
                ? undefined
                : icon === 'Beta'
                  ? '!h-5 !w-5'
                  : '!h-4 !w-4'
            }
          />
        ) : null}
      </span>
    )
  }

  if (variant === 'panel') {
    return (
      <span className={[modeBarBadgeClass(tone), className].filter(Boolean).join(' ')}>
        {icon ? <AppIcon name={icon} size="xs" className="!h-3 !w-3" /> : null}
        {label}
      </span>
    )
  }

  return (
    <span className={[headerBadgeClass(tone), className].filter(Boolean).join(' ')}>
      {icon ? <AppIcon name={icon} size="xs" className="!h-2.5 !w-2.5" /> : null}
      {label}
    </span>
  )
}
