export type HomeHubSummaryInput = {
  urgentRequests: number
  pendingFeedback: number
  needsProfile: boolean
}

export type HomeHubSummary = {
  total: number
  headline: string
  detail: string
}

const pluralRu = (count: number, one: string, few: string, many: string): string => {
  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) {
    return one
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few
  }

  return many
}

const formatRequestPart = (count: number): string =>
  `${count} ${pluralRu(count, 'заявка', 'заявки', 'заявок')}`

const formatFeedbackPart = (count: number): string =>
  `${count} ${pluralRu(count, 'отзыв', 'отзыва', 'отзывов')}`

export const buildHomeHubSummary = (input: HomeHubSummaryInput): HomeHubSummary => {
  const profileCount = input.needsProfile ? 1 : 0
  const total = input.urgentRequests + input.pendingFeedback + profileCount

  if (total === 0) {
    return {
      total: 0,
      headline: '0',
      detail: 'Всё спокойно',
    }
  }

  const parts: string[] = []

  if (input.urgentRequests > 0) {
    parts.push(formatRequestPart(input.urgentRequests))
  }

  if (input.pendingFeedback > 0) {
    parts.push(formatFeedbackPart(input.pendingFeedback))
  }

  if (input.needsProfile) {
    parts.push('Нужен профиль')
  }

  return {
    total,
    headline: String(total),
    detail: parts.join(' · '),
  }
}
