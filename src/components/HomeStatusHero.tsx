import React from 'react'
import type { HomeHubSummary } from '../lib/homeHubSummary'
import { APP_SKELETON_CLASS } from '../lib/appUiTokens'

type HomeStatusHeroProps = {
  summary: HomeHubSummary | null
  isLoading?: boolean
  footer?: React.ReactNode
}

export const HomeStatusHero: React.FC<HomeStatusHeroProps> = ({
  summary,
  isLoading = false,
  footer,
}) => {
  if (isLoading || !summary) {
    return (
      <div className="flex flex-col items-center gap-2 px-2 py-5 text-center" aria-busy="true">
        <span className={`${APP_SKELETON_CLASS} h-3 w-24`} />
        <span className={`${APP_SKELETON_CLASS} h-10 w-16`} />
        <span className={`${APP_SKELETON_CLASS} h-3 w-36`} />
      </div>
    )
  }

  const isCalm = summary.total === 0

  return (
    <div className="flex flex-col items-center gap-1 px-2 py-5 text-center">
      <p className="text-xs font-medium text-ink-muted">Сейчас важно</p>
      <p className="text-4xl font-bold tracking-tight text-ink tabular-nums">{summary.headline}</p>
      <p className={`text-sm ${isCalm ? 'text-ink-muted' : 'font-medium text-success'}`}>
        {summary.detail}
      </p>
      {footer ? <div className="mt-1 text-sm text-ink-muted">{footer}</div> : null}
    </div>
  )
}
