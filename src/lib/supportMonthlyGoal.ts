export type MonthlyGoalProgress = {
  goalStars: number
  starsCollected: number
  starsPercent: number
  periodLabel: string
}

export const resolveSupportMonthlyGoalStars = (value?: string): number => {
  if (!value?.trim()) {
    return 0
  }

  const trimmed = value.trim()
  const parsed = Number(trimmed)
  if (!Number.isInteger(parsed) || parsed <= 0 || String(parsed) !== trimmed) {
    return 0
  }
  return parsed
}

export const resolveMonthlyGoalProgress = (input: {
  starsTotal: number
  goalStars: number
  periodLabel: string
}): MonthlyGoalProgress | null => {
  if (!Number.isFinite(input.goalStars) || input.goalStars <= 0) {
    return null
  }

  const starsTotal = Number.isFinite(input.starsTotal) ? input.starsTotal : 0
  const starsCollected = Math.max(0, Math.round(starsTotal))
  const goalStars = Math.max(1, Math.round(input.goalStars))
  const starsPercent = Math.round((starsCollected / goalStars) * 100)

  return {
    goalStars,
    starsCollected,
    starsPercent,
    periodLabel: input.periodLabel,
  }
}

export const isMonthlyGoalOverfulfilled = (progress: MonthlyGoalProgress): boolean =>
  progress.starsCollected > progress.goalStars

export const resolveMonthlyGoalBarWidth = (starsPercent: number): number =>
  Math.min(100, starsPercent)

export const formatMonthlyGoalPercent = (progress: MonthlyGoalProgress): string =>
  `${progress.starsPercent}%`

export const formatMonthlyGoalLine = (progress: MonthlyGoalProgress): string =>
  `Собрано за ${progress.periodLabel}: ${progress.starsCollected} ★ из ${progress.goalStars} ★`

export const formatCommunityStarsCollectedLine = (
  periodLabel: string,
  starsCollected: number,
): string => `Собрано за ${periodLabel}: ${starsCollected} ★`
