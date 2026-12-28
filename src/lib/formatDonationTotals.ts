export type DonationTotals = {
  rubTotal: number
  starsTotal: number
}

export const formatDonationRub = (amount: number): string => `${amount} ₽`

export const formatDonationStars = (amount: number): string => `${amount} ★`

export const formatPersonalStarsDonationLine = (starsTotal: number): string | null => {
  if (starsTotal <= 0) {
    return null
  }
  return `Ваш донат Stars: ${formatDonationStars(starsTotal)}`
}

export const formatHubStarsActivityLine = (hubStars: number, myStars: number): string | null => {
  const hub = Math.max(0, Math.round(hubStars))
  const mine = Math.max(0, Math.round(myStars))
  if (hub <= 0 && mine <= 0) {
    return null
  }

  const parts: string[] = []
  if (hub > 0) {
    parts.push(`${formatDonationStars(hub)} в хабе`)
  }
  if (mine > 0) {
    parts.push(`ваш ${formatDonationStars(mine)}`)
  }

  return parts.join(' · ')
}
