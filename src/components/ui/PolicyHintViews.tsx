import React from 'react'
import { useOpenProfile } from '../../context/AppStackContext'
import { AppTabLink } from './AppTabLink'

export const ReferralProfileRequiredHint: React.FC = () => {
  const openProfile = useOpenProfile()

  return (
    <>
      Сначала заполните{' '}
      <button type="button" className="font-medium text-accent underline" onClick={openProfile}>
        профиль
      </button>
      , чтобы отправить заявку.
    </>
  )
}

export const ReferralMatchingDataRequiredHintView: React.FC = () => {
  const openProfile = useOpenProfile()

  return (
    <>
      Чтобы откликнуться, добавьте данные для отклика в{' '}
      <button type="button" className="font-medium text-accent underline" onClick={openProfile}>
        профиле
      </button>
      : заголовок и роль, грейд или скиллы.
    </>
  )
}

export { SentReferralRequestHintView } from './SentReferralRequestHintView'
