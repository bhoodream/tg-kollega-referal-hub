import React from 'react'
import { APP_LIST_ROW_CLASS } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'
import { TabActionMark } from './TabActionMark'

type AppListRowProps = {
  title: string
  subtitle?: string
  leading?: React.ReactNode
  trailing?: React.ReactNode
  showChevron?: boolean
  actionMark?: boolean
  actionMarkLabel?: string
  onPress?: () => void
  className?: string
}

export const AppListRow: React.FC<AppListRowProps> = ({
  title,
  subtitle,
  leading,
  trailing,
  showChevron = true,
  actionMark = false,
  actionMarkLabel,
  onPress,
  className = '',
}) => {
  const rowClass = `${APP_LIST_ROW_CLASS} ${actionMark ? 'relative' : ''} ${className}`.trim()

  const content = (
    <>
      {actionMark ? <TabActionMark label={actionMarkLabel} /> : null}
      {leading ? <span className="shrink-0">{leading}</span> : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold leading-snug text-ink">{title}</span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-xs text-ink-muted">{subtitle}</span>
        ) : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center self-center">{trailing}</span> : null}
      {showChevron && onPress ? (
        <AppIcon name="ChevronRight" size="sm" className="shrink-0 text-ink-muted" />
      ) : null}
    </>
  )

  if (!onPress) {
    return <div className={rowClass}>{content}</div>
  }

  return (
    <button type="button" onClick={onPress} className={`${rowClass} cursor-pointer`}>
      {content}
    </button>
  )
}
