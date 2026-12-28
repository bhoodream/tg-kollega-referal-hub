import React, { useContext } from 'react'
import type { HubBranding } from '../lib/hubConfig'
import { HubConfigContext } from '../context/HubConfigContext'
import { PAGE_GUTTER } from '../lib/appUiTokens'

type AppBrandingFooterProps = {
  branding?: HubBranding
}

export const AppBrandingFooter: React.FC<AppBrandingFooterProps> = ({
  branding: fallbackBranding,
}) => {
  const hubConfig = useContext(HubConfigContext)
  const branding = hubConfig?.branding ?? fallbackBranding

  if (!branding) {
    return null
  }

  return (
    <footer className={`${PAGE_GUTTER} border-t border-border/20 py-4 text-center`}>
      <p className="text-xs font-medium text-ink">{branding.name}</p>
      {branding.greeting ? (
        <p className="mt-0.5 text-[11px] text-ink-muted">{branding.greeting}</p>
      ) : null}
    </footer>
  )
}
