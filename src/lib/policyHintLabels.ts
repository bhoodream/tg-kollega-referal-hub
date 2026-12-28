import type { HubPublicPolicies } from './hubConfig'
import type { DictionaryType, ReferralRequestStatus } from './types'

const timesPerDay = (count: number): string => {
  if (count === 1) {
    return '1 раза в сутки'
  }
  return `${count} раз в сутки`
}

export const roleChangeHint = (policies: HubPublicPolicies): string => {
  const { maxRoleChangesPerDay } = policies.quotas
  return `Роль в хабе можно менять не чаще ${timesPerDay(maxRoleChangesPerDay)}. Выберите роль осознанно.`
}

export const publishOpportunityHint = (policies: HubPublicPolicies): string => {
  const { maxOpportunitiesPerDay, maxPublishedOpportunities, opportunityDedupDays } =
    policies.quotas
  return `До ${maxOpportunitiesPerDay} публикаций в сутки, не более ${maxPublishedOpportunities} активных. Повтор company+role+grade — не чаще раз в ${opportunityDedupDays} дней.`
}

export const referralRequestHint = (policies: HubPublicPolicies): string => {
  const { maxReferralRequestsPerDay, maxActiveReferralRequests } = policies.quotas
  return `До ${maxReferralRequestsPerDay} заявок в сутки, не более ${maxActiveReferralRequests} активных одновременно.`
}

export const referralProfileRequiredHint = (): string =>
  'Сначала заполните профиль во вкладке «Профиль», чтобы отправить заявку.'

export const referralMatchingDataRequiredHint = (): string =>
  'Чтобы откликнуться, добавьте данные для отклика во вкладке «Профиль»: заголовок и роль, грейд или скиллы.'

export const sentReferralRequestHintLead = (): string =>
  'Заявка уже отправлена. Подробности — во вкладке'

const CREATABLE_DICTIONARY_LABELS: Partial<Record<DictionaryType, string>> = {
  companies: 'компании',
  skills: 'скиллы',
}

export const dictionaryCreateHint = (
  policies: HubPublicPolicies,
  entityLabel: string,
): string => {
  const { maxDictionaryCreatesPerDay } = policies.quotas
  return `Новые ${entityLabel} — до ${maxDictionaryCreatesPerDay} в сутки на весь хаб.`
}

export const dictionaryCreateHintForType = (
  policies: HubPublicPolicies,
  type: DictionaryType,
): string => dictionaryCreateHint(policies, CREATABLE_DICTIONARY_LABELS[type] ?? 'записи')

export const feedbackTextHint = (policies: HubPublicPolicies): string => {
  const { feedbackText } = policies.content
  return `Текст отзыва — до ${feedbackText} символов. Один отзыв на заявку.`
}

export const requestStatusChangeHint = (): string =>
  'Статус заявки нельзя отменить. «Отклонена» и «Завершена» — финальные.'

export const confirmRoleChange = (policies: HubPublicPolicies): string => {
  const { maxRoleChangesPerDay } = policies.quotas
  return `Сменить роль в хабе? Менять её можно не чаще ${timesPerDay(maxRoleChangesPerDay)}.`
}

export const confirmPublishOpportunity = (policies: HubPublicPolicies): string => {
  const { maxOpportunitiesPerDay } = policies.quotas
  return `Опубликовать реф? Лимит — ${maxOpportunitiesPerDay} публикаций в сутки.`
}

export const confirmDeleteOpportunity = (title: string): string =>
  `Удалить «${title}»? Действие нельзя отменить.`

export const confirmReferralRequest = (policies: HubPublicPolicies): string => {
  const { maxReferralRequestsPerDay } = policies.quotas
  return `Отправить заявку рефереру? Лимит — ${maxReferralRequestsPerDay} заявок в сутки.`
}

export const confirmWithdrawReferralRequest = (): string =>
  'Отозвать заявку? После отзыва можно будет отправить новую на этот реф.'

export const confirmTerminalRequestStatus = (status: ReferralRequestStatus): string => {
  if (status === 'rejected') {
    return 'Отклонить заявку? Статус «Отклонена» нельзя отменить.'
  }
  return 'Завершить заявку? Статус «Завершена» нельзя отменить.'
}

