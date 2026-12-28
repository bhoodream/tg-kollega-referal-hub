import type { MemberRole, OpportunityStatus, ReferralRequestStatus, SearchStatus } from './types'

export const REFERRAL_REQUEST_STATUS_LABELS: Record<ReferralRequestStatus, string> = {
  new: 'Новая',
  seen: 'Просмотрена',
  referred: 'Реферал дан',
  rejected: 'Отклонена',
  completed: 'Завершена',
  withdrawn: 'Отозвана',
}

export const OPPORTUNITY_MY_REQUEST_BADGE_LABELS: Record<
  Exclude<ReferralRequestStatus, 'withdrawn'>,
  string
> = {
  new: 'Заявка отправлена',
  seen: 'Заявка просмотрена',
  referred: 'Вам дали реферал',
  rejected: 'Заявка отклонена',
  completed: 'Заявка завершена',
}

export const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  candidate: 'Соискатель',
  referrer: 'Реферер',
  both: 'Оба',
}

export const SEARCH_STATUS_LABELS: Record<SearchStatus, string> = {
  active: 'В поиске',
  passive: 'Открыт к предложениям',
  hired: 'Не в поиске',
  hiring: 'Нанимаю',
}

export const OPPORTUNITY_STATUS_LABELS: Record<OpportunityStatus, string> = {
  draft: 'Черновик',
  published: 'Опубликован',
  archived: 'В архиве',
}

export const formatMatchCount = (count: number): string => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) {
    return `${count} совпадение`
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} совпадения`
  }
  return `${count} совпадений`
}

export const UI_ERRORS = {
  loadOpportunities: 'Не удалось загрузить рефы',
  loadRequests: 'Не удалось загрузить заявки',
  loadSession: 'Не удалось загрузить сессию',
  loadMembers: 'Не удалось загрузить участников',
  initDataUnavailable: 'Данные Telegram недоступны',
} as const
