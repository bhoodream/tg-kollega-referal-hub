export const STARS_DONATION_DESCRIPTION_PREFIX = 'Добровольный донат проекту'

export const STARS_DONATION_PRICE_LABEL = 'Донат'

export const resolveStarsDonationDescription = (hubName: string): string =>
  `${STARS_DONATION_DESCRIPTION_PREFIX} ${hubName.trim()}`

export const resolveStarsDonationTitle = (hubName: string): string =>
  `Донат: ${hubName.trim()}`
