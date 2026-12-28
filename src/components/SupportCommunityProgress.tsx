import React from 'react'
import type { MonthlyGoalProgress } from '../lib/supportMonthlyGoal'
import {
  formatMonthlyGoalLine,
  formatMonthlyGoalPercent,
  isMonthlyGoalOverfulfilled,
  resolveMonthlyGoalBarWidth,
} from '../lib/supportMonthlyGoal'

type SupportCommunityProgressProps = {
  progress: MonthlyGoalProgress
  className?: string
}

export const SupportCommunityProgress: React.FC<SupportCommunityProgressProps> = ({
  progress,
  className = '',
}) => {
  const overfulfilled = isMonthlyGoalOverfulfilled(progress)
  const barWidth = resolveMonthlyGoalBarWidth(progress.starsPercent)

  return (
    <div className={`space-y-2 ${className}`.trim()}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <p className="font-medium tabular-nums text-ink">{formatMonthlyGoalLine(progress)}</p>
        <p
          className={`shrink-0 text-xs font-semibold tabular-nums ${
            overfulfilled ? 'text-success' : 'text-support'
          }`}
        >
          {formatMonthlyGoalPercent(progress)}
        </p>
      </div>
      <div
        className="relative h-2 overflow-hidden rounded-full bg-border/40"
        role="progressbar"
        aria-valuenow={progress.starsPercent}
        aria-valuemin={0}
        aria-valuemax={Math.max(100, progress.starsPercent)}
        aria-label={formatMonthlyGoalLine(progress)}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            overfulfilled ? 'bg-gradient-to-r from-support via-support to-success' : 'bg-support'
          }`}
          style={{ width: `${barWidth}%` }}
        />
        {overfulfilled ? (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-1 rounded-full bg-success/90 shadow-[0_0_8px_var(--color-success)]"
            aria-hidden
          />
        ) : null}
      </div>
    </div>
  )
}
