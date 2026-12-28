import React from 'react'
import {
  formatRecordTimestampsMeta,
  readRecordTimestampParts,
  type RecordTimestampsInput,
} from '../../lib/recordTimestamps'
import { AppIcon } from '../icons/AppIcon'

type AppCardTimestampsProps = RecordTimestampsInput & {
  compact?: boolean
}

const timestampTextClass = (compact: boolean): string =>
  compact ? 'text-xs leading-4 text-ink-muted/80' : 'text-xs text-ink-muted'

export const AppCardTimestamps: React.FC<AppCardTimestampsProps> = ({
  compact = false,
  ...record
}) => {
  const parts = readRecordTimestampParts(record)
  const label = formatRecordTimestampsMeta(record)
  if (!parts || !label) {
    return null
  }

  const textClass = timestampTextClass(compact)

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${textClass}`}>
      {parts.created ? (
        <span className="inline-flex items-center gap-1">
          <AppIcon name="Calendar" size="xs" />
          {parts.created}
        </span>
      ) : null}
      {parts.updated ? (
        <span className="inline-flex items-center gap-1">
          <AppIcon name="RefreshCw" size="xs" />
          {parts.updated}
        </span>
      ) : null}
    </div>
  )
}
