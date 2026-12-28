import React, { useContext, useState } from 'react'
import type { HubBranding } from '../lib/hubConfig'
import { HubConfigContext } from '../context/HubConfigContext'
import { useAppSession } from '../context/AppSessionContext'
import { APP_HEADER_CLASS } from '../lib/appUiTokens'
import { resolveHeaderBadges } from '../lib/headerBadges'
import { MEMBER_ROLE_ICONS } from '../lib/statusStyles'
import { MEMBER_ROLE_LABELS } from '../lib/uiLabels'
import { AppIcon } from './icons/AppIcon'
import { AppHeaderBadge } from './ui/AppHeaderBadge'

type AppHeaderProps = {
  branding: HubBranding
  readonly?: boolean
}

export const AppHeader: React.FC<AppHeaderProps> = ({ branding: _fallbackBranding }) => {
  const hubConfig = useContext(HubConfigContext)
  const { session } = useAppSession()
  const member = session?.member
  const photoUrl = session?.photoUrl
  const [photoFailed, setPhotoFailed] = useState(false)
  const headerBadges = hubConfig ? resolveHeaderBadges(hubConfig) : []
  const showPhoto = Boolean(photoUrl) && !photoFailed

  return (
    <header className={APP_HEADER_CLASS}>
      <div className="flex items-center justify-between gap-3 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent/15 text-accent">
            {showPhoto ? (
              <img
                src={photoUrl ?? undefined}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <AppIcon name="User" size="sm" />
            )}
          </span>
          <div className="min-w-0">
            {member ? (
              <>
                <p className="truncate text-sm font-semibold tracking-tight text-ink">{member.display_name}</p>
                <div className="flex min-w-0 items-center gap-1.5">
                  {member.telegram_username ? (
                    <p className="truncate text-xs text-ink-muted">@{member.telegram_username}</p>
                  ) : null}
                  <AppHeaderBadge
                    label={MEMBER_ROLE_LABELS[member.role]}
                    tone="accent"
                    icon={MEMBER_ROLE_ICONS[member.role]}
                  />
                </div>
              </>
            ) : (
              <p className="truncate text-sm font-semibold tracking-tight text-ink-muted">Загрузка…</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {headerBadges.map((badge) => (
            <AppHeaderBadge
              key={`${badge.source}-${badge.label}`}
              label={badge.label}
              tone={badge.tone}
              icon={badge.icon}
            />
          ))}
        </div>
      </div>
    </header>
  )
}
