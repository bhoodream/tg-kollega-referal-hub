import type { DictionaryType } from './types'

export const APP_TOAST_MESSAGES = {
  profileSaved: 'Профиль сохранён',
  profileSaveFailed: 'Не удалось сохранить профиль',
  roleSaved: 'Роль обновлена',
  roleSaveFailed: 'Не удалось обновить роль',
  opportunityPublished: 'Реф опубликован',
  opportunityPublishFailed: 'Не удалось опубликовать реф',
  opportunityDeleted: 'Реф удалён',
  opportunityDeleteFailed: 'Не удалось удалить реф',
  opportunityUpdated: 'Реф сохранён',
  opportunityUpdateFailed: 'Не удалось сохранить реф',
  requestSent: 'Заявка отправлена',
  requestSendFailed: 'Не удалось отправить заявку',
  requestUpdated: 'Статус заявки обновлён',
  requestUpdateFailed: 'Не удалось обновить заявку',
  requestWithdrawn: 'Заявка отозвана',
  feedbackSaved: 'Отзыв сохранён',
  feedbackSaveFailed: 'Не удалось сохранить отзыв',
  feedbackUpdated: 'Отзыв обновлён',
  feedbackUpdateFailed: 'Не удалось обновить отзыв',
  feedbackDeleted: 'Отзыв удалён',
  feedbackDeleteFailed: 'Не удалось удалить отзыв',
  dictionaryCompanyCreated: 'Компания добавлена',
  dictionarySkillCreated: 'Скилл добавлен',
  dictionaryCompanyCreateFailed: 'Не удалось добавить компанию',
  dictionarySkillCreateFailed: 'Не удалось добавить скилл',
  readonlyBlocked: 'Сейчас доступен только просмотр',
  supportContributionThanks: 'Спасибо за взнос',
  supportStarsThanks: 'Спасибо за донат',
  supportCancelled: 'Оплата отменена',
  supportFailed: 'Не удалось открыть оплату',
  hrPitchCopied: 'Pitch для HR скопирован',
  hrPitchCopyFailed: 'Не удалось скопировать pitch',
  genericError: 'Что-то пошло не так. Попробуйте ещё раз',
} as const

const DICTIONARY_CREATE_TOASTS: Partial<
  Record<
    DictionaryType,
    { success: keyof typeof APP_TOAST_MESSAGES; failed: keyof typeof APP_TOAST_MESSAGES }
  >
> = {
  companies: {
    success: 'dictionaryCompanyCreated',
    failed: 'dictionaryCompanyCreateFailed',
  },
  skills: {
    success: 'dictionarySkillCreated',
    failed: 'dictionarySkillCreateFailed',
  },
}

export const getDictionaryCreateToastMessages = (
  type: DictionaryType,
): { success: string; failed: string } => {
  const entry = DICTIONARY_CREATE_TOASTS[type]
  if (!entry) {
    return {
      success: APP_TOAST_MESSAGES.genericError,
      failed: APP_TOAST_MESSAGES.genericError,
    }
  }

  return {
    success: APP_TOAST_MESSAGES[entry.success],
    failed: APP_TOAST_MESSAGES[entry.failed],
  }
}
