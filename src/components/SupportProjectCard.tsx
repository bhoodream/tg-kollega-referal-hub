import React from 'react'
import { useSupportDonation } from '../hooks/useSupportDonation'
import { useHubConfig } from '../context/HubConfigContext'
import { formatPersonalStarsDonationLine } from '../lib/formatDonationTotals'
import {
  formatCommunityStarsCollectedLine,
  resolveMonthlyGoalProgress,
} from '../lib/supportMonthlyGoal'
import type { AppIconName } from '../lib/appIconName'
import {
  APP_SECONDARY_CTA_CLASS,
  APP_SKELETON_CLASS,
  APP_SUPPORT_CARD_CLASS,
  APP_SUPPORT_ICON_CHIP_CLASS,
} from '../lib/appUiTokens'
import { AppIcon } from './icons/AppIcon'
import { SupportCommunityProgress } from './SupportCommunityProgress'

type SupportTotals = {
  starsTotal: number
  periodLabel: string
}

type SupportProjectCardProps = {
  totals?: SupportTotals | null
  hubStarsTotal?: number | null
  hubPeriodLabel?: string | null
  isTotalsLoading?: boolean
}

const TELEGRAM_STAR_AMOUNT_CLASS = 'fill-amber-400 text-amber-400'

const PresetRow: React.FC<{
  label: string
  icon: AppIconName
  amounts: number[]
  renderAmount: (amount: number) => React.ReactNode
  disabled: boolean
  pendingAmount: number | null
  onSelect: (amount: number) => void
}> = ({ label, icon, amounts, renderAmount, disabled, pendingAmount, onSelect }) => (
  <div className="space-y-2">
    <div className="flex items-center gap-2">
      <AppIcon
        name={icon}
        size="xs"
        className="text-ink-muted"
        aria-hidden
      />
      <p className="text-xs font-medium text-ink-muted">{label}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      {amounts.map((amount) => {
        const isActive = pendingAmount === amount
        return (
          <button
            key={`${label}-${amount}`}
            type="button"
            disabled={disabled}
            aria-busy={isActive}
            onClick={() => onSelect(amount)}
            className={`${APP_SECONDARY_CTA_CLASS} min-w-[4.5rem] disabled:cursor-not-allowed disabled:opacity-45 ${
              isActive ? 'ring-2 ring-support/45' : ''
            }`}
          >
            {isActive ? (
              <span className="inline-flex items-center justify-center gap-1.5">
                <AppIcon
                  name="Loader2"
                  size="xs"
                  className="animate-spin"
                  aria-hidden
                />
                {renderAmount(amount)}
              </span>
            ) : (
              renderAmount(amount)
            )}
          </button>
        )
      })}
    </div>
  </div>
)

export const SupportProjectCard: React.FC<SupportProjectCardProps> = ({
  totals = null,
  hubStarsTotal = null,
  hubPeriodLabel = null,
  isTotalsLoading = false,
}) => {
  const { support } = useHubConfig()
  const { pendingChannel, pendingAmount, isPending, donateStars } = useSupportDonation()

  if (!support.enabled) {
    return null
  }

  const periodLabel = totals?.periodLabel ?? hubPeriodLabel ?? ''
  const personalStarsLine =
    totals && !isTotalsLoading ? formatPersonalStarsDonationLine(totals.starsTotal) : null
  const hubProgress =
    hubStarsTotal == null
      ? null
      : resolveMonthlyGoalProgress({
          starsTotal: hubStarsTotal,
          goalStars: support.monthlyGoalStars,
          periodLabel,
        })

  const paymentsPreview = support.paymentsMode === 'preview'
  const presetsDisabled = isPending || paymentsPreview

  let communityBlock: React.ReactNode = null
  if (hubStarsTotal != null) {
    communityBlock = hubProgress ? (
      <SupportCommunityProgress progress={hubProgress} />
    ) : (
      <p className="text-sm font-medium tabular-nums text-ink">
        {formatCommunityStarsCollectedLine(periodLabel, hubStarsTotal)}
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {paymentsPreview ? (
        <p className="rounded-xl border border-warning/35 bg-warning/10 px-3 py-2 text-sm text-ink">
          Демо — без списания. Кнопки оплаты только для просмотра интерфейса.
        </p>
      ) : null}
      <article className={APP_SUPPORT_CARD_CLASS}>
        <div className="space-y-4 px-4 py-4">
          <div className="flex items-start gap-3">
            <span className={APP_SUPPORT_ICON_CHIP_CLASS}>
              <AppIcon
                name="Star"
                size="sm"
              />
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="space-y-1">
                <p className="text-base font-semibold text-ink">Поддержка хаба</p>
                <p className="text-sm leading-snug text-ink-muted">
                  Хаб живёт на донаты участников — серверы, домены и разработка. На работу хаба
                  донаты не влияют.
                </p>
              </div>

              {isTotalsLoading ? (
                <div
                  className="space-y-1.5"
                  aria-busy="true"
                  aria-label="Загрузка взноса"
                >
                  <span className={`${APP_SKELETON_CLASS} block h-3 w-full max-w-[15rem]`} />
                  <span className={`${APP_SKELETON_CLASS} block h-2 w-full rounded-full`} />
                </div>
              ) : (
                <>
                  {communityBlock}
                  {personalStarsLine ? (
                    <p className="text-sm leading-snug tabular-nums text-ink-muted">
                      {personalStarsLine}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </div>

          <PresetRow
            label="Telegram Stars"
            icon="Star"
            amounts={support.starsPresets}
            renderAmount={(amount) => (
              <span className="inline-flex items-center gap-1 tabular-nums">
                {amount}
                <AppIcon
                  name="Star"
                  size="xs"
                  className={TELEGRAM_STAR_AMOUNT_CLASS}
                  aria-hidden
                />
              </span>
            )}
            disabled={presetsDisabled}
            pendingAmount={pendingChannel === 'stars' ? pendingAmount : null}
            onSelect={(amount) => {
              if (paymentsPreview) {
                return
              }
              void donateStars(amount)
            }}
          />
        </div>
      </article>
    </div>
  )
}
