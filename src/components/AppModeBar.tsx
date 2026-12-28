import React, { useContext } from 'react'
import { HubConfigContext } from '../context/HubConfigContext'
import { APP_MODE_BAR_CLASS } from '../lib/appUiTokens'
import { resolveHeaderBadgeChromePresentations } from '../lib/headerBadges'
import { AppHeaderBadge } from './ui/AppHeaderBadge'

export const AppModeBar: React.FC = () => {
  const hubConfig = useContext(HubConfigContext)
  const badges = hubConfig ? resolveHeaderBadgeChromePresentations(hubConfig) : []

  if (!badges.length) {
    return null
  }

  return (
    <div className={APP_MODE_BAR_CLASS}>
      <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
        {badges.map((badge) => (
          <AppHeaderBadge
            key={`${badge.source}-${badge.label}`}
            label={badge.displayLabel}
            tone={badge.tone}
            icon={badge.icon}
            variant="panel"
          />
        ))}
      </div>
    </div>
  )
}
