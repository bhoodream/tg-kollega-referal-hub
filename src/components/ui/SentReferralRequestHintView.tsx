import React from 'react'
import { REQUESTS_PATH } from '../../lib/constants'
import { sentReferralRequestHintLead } from '../../lib/policyHintLabels'
import { AppTabLink } from './AppTabLink'

export const SentReferralRequestHintView: React.FC = () => (
  <>
    {sentReferralRequestHintLead()}{' '}
    <AppTabLink path={REQUESTS_PATH}>Заявки</AppTabLink>.
  </>
)
