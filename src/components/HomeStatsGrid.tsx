import React from 'react'
import type { HubParticipantStats } from '../lib/hubParticipantStats'
import type { HubStatCategory } from '../lib/hubStatCategory'
import { formatHubStarsActivityLine } from '../lib/formatDonationTotals'
import { formatCommunityStarsCollectedLine } from '../lib/supportMonthlyGoal'
import {
  APP_SKELETON_CLASS,
  APP_SUPPORT_CARD_CLASS,
  APP_SUPPORT_CARD_INTERACTIVE_CLASS,
  APP_SUPPORT_ICON_CHIP_CLASS,
  APP_SUPPORT_LABEL_CLASS,
} from '../lib/appUiTokens'
import { AppIcon } from './icons/AppIcon'
import { SupportCommunityProgress } from './SupportCommunityProgress'

type HomeStatsGridProps = {
  stats: HubParticipantStats | null
  isLoading?: boolean
  donationsEnabled?: boolean
  onCategoryPress?: (category: HubStatCategory) => void
  onDonationsPress?: () => void
}

type StatTileProps = {
  label: string
  value: string
  hint?: string
  hintAccent?: boolean
  onPress?: () => void
}

const StatTile: React.FC<StatTileProps> = ({ label, value, hint, hintAccent = false, onPress }) => {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-widest text-ink-muted">{label}</p>
        {onPress ? (
          <AppIcon
            name="ChevronRight"
            size="xs"
            className="shrink-0 text-ink-muted/70"
          />
        ) : null}
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-ink">{value}</p>
      {hint ? (
        <p
          className={`mt-0.5 text-xs ${hintAccent ? 'font-medium text-accent' : 'text-ink-muted'}`}
        >
          {hint}
        </p>
      ) : null}
    </>
  )

  const className =
    'rounded-2xl border border-border/35 bg-surface/90 px-3 py-3 text-left transition-colors'

  if (!onPress) {
    return <div className={className}>{content}</div>
  }

  return (
    <button
      type="button"
      className={`${className} hover:bg-surface cursor-pointer`}
      onClick={onPress}
    >
      {content}
    </button>
  )
}

const DonationStatSkeleton: React.FC = () => (
  <div
    className={`${APP_SKELETON_CLASS} col-span-2 h-[8.5rem] w-full rounded-2xl`}
    aria-busy="true"
  />
)

const DonationStatTile: React.FC<{
  stats: HubParticipantStats
  onPress?: () => void
}> = ({ stats, onPress }) => {
  const starsActivityLine = formatHubStarsActivityLine(stats.donationsStars, stats.myDonationsStars)
  const goalProgress =
    stats.monthlyGoalStars > 0
      ? {
          goalStars: stats.monthlyGoalStars,
          starsCollected: stats.monthlyStarsCollected,
          starsPercent: stats.monthlyStarsPercent,
          periodLabel: stats.donationPeriodLabel,
        }
      : null

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={APP_SUPPORT_ICON_CHIP_CLASS}>
            <AppIcon
              name="Star"
              size="sm"
            />
          </span>
          <div className="min-w-0">
            <p className={APP_SUPPORT_LABEL_CLASS}>Поддержка</p>
            <p className="mt-0.5 text-xs text-ink-muted">{stats.donationPeriodLabel}</p>
          </div>
        </div>
        {onPress ? (
          <AppIcon
            name="ChevronRight"
            size="xs"
            className="mt-1 shrink-0 text-support/70"
          />
        ) : null}
      </div>

      {goalProgress ? (
        <SupportCommunityProgress
          className="mt-3"
          progress={goalProgress}
        />
      ) : (
        <p className="mt-3 text-sm font-medium tabular-nums text-ink">
          {formatCommunityStarsCollectedLine(
            stats.donationPeriodLabel,
            stats.monthlyStarsCollected,
          )}
        </p>
      )}
      {starsActivityLine ? (
        <div className="mt-3 flex items-center gap-2 border-t border-border/25 pt-2.5">
          <AppIcon
            name="Star"
            size="xs"
            className="shrink-0 fill-amber-400 text-amber-400"
            aria-hidden
          />
          <p className="text-xs leading-snug tabular-nums text-ink-muted">
            <span className="font-medium text-amber-500/90">Stars</span>
            <span className="text-ink-muted/70"> · </span>
            {starsActivityLine}
          </p>
        </div>
      ) : null}
    </>
  )

  if (!onPress) {
    return (
      <div className={`col-span-2 w-full px-4 py-3.5 ${APP_SUPPORT_CARD_CLASS}`}>{content}</div>
    )
  }

  return (
    <button
      type="button"
      className={`col-span-2 w-full px-4 py-3.5 ${APP_SUPPORT_CARD_INTERACTIVE_CLASS}`}
      onClick={onPress}
    >
      {content}
    </button>
  )
}

const StatsSkeleton: React.FC<{ donationsEnabled?: boolean }> = ({ donationsEnabled = false }) => (
  <div
    className="grid grid-cols-2 gap-2"
    aria-busy="true"
  >
    {Array.from({ length: 4 }).map((_, index) => (
      <span
        key={`stats-skeleton-${index}`}
        className={`${APP_SKELETON_CLASS} h-[5.25rem] w-full rounded-2xl`}
      />
    ))}
    {donationsEnabled ? <DonationStatSkeleton /> : null}
  </div>
)

export const HomeStatsGrid: React.FC<HomeStatsGridProps> = ({
  stats,
  isLoading = false,
  donationsEnabled = false,
  onCategoryPress,
  onDonationsPress,
}) => {
  if (isLoading || !stats) {
    return <StatsSkeleton donationsEnabled={donationsEnabled} />
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <StatTile
        label="Компании"
        value={String(stats.companiesTotal)}
        hint={`${stats.companiesWithRefs} с рефами`}
        hintAccent
        onPress={onCategoryPress ? () => onCategoryPress('companies') : undefined}
      />
      <StatTile
        label="Направления"
        value={String(stats.roles)}
        onPress={onCategoryPress ? () => onCategoryPress('roles') : undefined}
      />
      <StatTile
        label="Скиллы"
        value={String(stats.skills)}
        onPress={onCategoryPress ? () => onCategoryPress('skills') : undefined}
      />
      <StatTile
        label="Грейды"
        value={String(stats.grades)}
        onPress={onCategoryPress ? () => onCategoryPress('grades') : undefined}
      />
      {donationsEnabled ? (
        <DonationStatTile
          stats={stats}
          onPress={onDonationsPress}
        />
      ) : null}
    </div>
  )
}
