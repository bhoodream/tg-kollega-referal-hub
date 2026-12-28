import React from 'react'
import { useHubConfig } from '../context/HubConfigContext'
import { useAppStackContext } from '../context/AppStackContext'
import { APP_SUPPORT_CHROME_CTA_CLASS } from '../lib/appUiTokens'
import { AppIcon } from './icons/AppIcon'

export const DonationHeaderCta: React.FC = () => {
  const { support } = useHubConfig()
  const { push } = useAppStackContext()

  if (!support.enabled) {
    return null
  }

  return (
    <button
      type="button"
      aria-label="Поддержать хаб"
      className={APP_SUPPORT_CHROME_CTA_CLASS}
      onClick={() => push({ id: 'support-donation' })}
    >
      <AppIcon
        name="Star"
        size="sm"
      />
    </button>
  )
}
