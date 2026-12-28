import React from 'react'
import { APP_CARD_CLASS } from '../../lib/appUiTokens'
import type { RecordTimestampsInput } from '../../lib/recordTimestamps'
import { AppCardTimestamps } from './AppCardTimestamps'

type AppCardProps = {
  title?: string
  meta?: string
  badge?: React.ReactNode
  timestamps?: RecordTimestampsInput
  children?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  compact?: boolean
}

export const AppCard: React.FC<AppCardProps> = ({
  title,
  meta,
  badge,
  timestamps,
  children,
  actions,
  className = '',
  compact = false,
}) => (
  <article
    className={`${APP_CARD_CLASS} ${compact ? 'space-y-2 p-3' : 'space-y-3 p-4'} ${className}`.trim()}
  >
    {title || meta || badge ? (
      <div className={`flex items-start justify-between ${compact ? 'gap-2' : 'gap-3'}`}>
        <div className={`min-w-0 ${compact ? 'space-y-0.5' : 'space-y-1'}`}>
          {title ? (
            <h3
              className={
                compact
                  ? 'text-[15px] font-semibold leading-snug text-ink'
                  : 'font-semibold text-ink'
              }
            >
              {title}
            </h3>
          ) : null}
          {meta ? (
            <p className={compact ? 'text-xs text-ink-muted' : 'text-sm text-ink-muted'}>{meta}</p>
          ) : null}
        </div>
        {badge}
      </div>
    ) : null}
    {children}
    {timestamps ? <AppCardTimestamps compact={compact} {...timestamps} /> : null}
    {actions ? <div className={compact ? 'pt-0.5' : 'pt-1'}>{actions}</div> : null}
  </article>
)
