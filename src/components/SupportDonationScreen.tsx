import React from 'react'
import { useAppStackContext } from '../context/AppStackContext'
import { useHubStatsQuery } from '../hooks/useHubStatsQuery'
import { useSupportTotalsQuery } from '../hooks/useSupportTotalsQuery'
import { SupportProjectCard } from './SupportProjectCard'
import { AppStackScreen } from './ui/AppStackScreen'

export const SupportDonationScreen: React.FC = () => {
  const { pop } = useAppStackContext()
  const totalsQuery = useSupportTotalsQuery()
  const hubStatsQuery = useHubStatsQuery()

  return (
    <AppStackScreen
      title="Взнос и поддержка"
      onBack={pop}
    >
      <SupportProjectCard
        totals={
          totalsQuery.data
            ? {
                starsTotal: totalsQuery.data.starsTotal,
                periodLabel: totalsQuery.data.periodLabel,
              }
            : null
        }
        hubStarsTotal={hubStatsQuery.data?.monthlyStarsCollected ?? null}
        hubPeriodLabel={hubStatsQuery.data?.donationPeriodLabel ?? null}
        isTotalsLoading={
          (totalsQuery.isLoading && !totalsQuery.data) ||
          (hubStatsQuery.isLoading && !hubStatsQuery.data)
        }
      />
    </AppStackScreen>
  )
}
