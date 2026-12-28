import React from 'react'
import type { HubPublicConfig } from '../lib/hubConfig'
import { useAppSession } from '../context/AppSessionContext'
import { useOpenProfile } from '../context/AppStackContext'
import {
  APP_FLOATING_CHROME_CLASS,
  APP_CHROME_ICON_BUTTON_SM_CLASS,
} from '../lib/appUiTokens'
import { AppFloatingBar } from './ui/AppFloatingBar'
import { AppSegmentedControl } from './ui/AppSegmentedControl'
import { AppIcon } from './icons/AppIcon'
import { DonationHeaderCta } from './DonationHeaderCta'
import type { AppPerspective } from '../hooks/useAppPerspective'

type AppFloatingChromeProps = {
  perspective: AppPerspective
  onPerspectiveChange: (value: AppPerspective) => void
  branding: HubPublicConfig['branding']
  hasModeBar?: boolean
}

export const AppFloatingChrome: React.FC<AppFloatingChromeProps> = ({
  perspective,
  onPerspectiveChange,
  branding: _fallbackBranding,
  hasModeBar = false,
}) => {
  const { session } = useAppSession()
  const openProfile = useOpenProfile()
  const photoUrl = session?.photoUrl
  const [photoFailed, setPhotoFailed] = React.useState(false)
  const showPhoto = Boolean(photoUrl) && !photoFailed

  return (
    <div
      className={[
        APP_FLOATING_CHROME_CLASS,
        hasModeBar ? 'pt-1' : 'pt-[max(0.5rem,env(safe-area-inset-top))]',
      ].join(' ')}
    >
      <AppFloatingBar className="pointer-events-auto grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-center gap-x-2 py-2 pl-2 pr-1.5">
        <button
          type="button"
          aria-label="Профиль"
          className={`${APP_CHROME_ICON_BUTTON_SM_CLASS} overflow-hidden p-0`}
          onClick={openProfile}
        >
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
        </button>

        <div className="flex min-w-0 justify-center">
          <AppSegmentedControl
            value={perspective}
            onChange={onPerspectiveChange}
            options={[
              { value: 'candidate', label: 'Соискатель' },
              { value: 'referrer', label: 'Реферер' },
            ]}
          />
        </div>

        <div className="flex items-center justify-end">
          <DonationHeaderCta />
        </div>
      </AppFloatingBar>
    </div>
  )
}
