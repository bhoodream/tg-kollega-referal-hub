import React, { useEffect, useState } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { isNotFoundApiError } from '../lib/isNotFoundApiError'
import type { ReferralRequestStatus } from '../lib/types'
import { canSendReferralRequest } from '../lib/constants'
import { hasMatchingProfileData } from '../lib/matchingProfile'
import { readRecordTimestamps } from '../lib/recordTimestamps'
import { showTelegramConfirm } from '../lib/telegramChrome'
import { APP_TOAST_MESSAGES } from '../lib/toastMessages'
import {
  confirmDeleteOpportunity,
  confirmReferralRequest,
  referralMatchingDataRequiredHint,
  referralRequestHint,
} from '../lib/policyHintLabels'
import { useHubConfig, useHubPolicies } from '../context/HubConfigContext'
import { useAppSession } from '../context/AppSessionContext'
import { useAppStackContext } from '../context/AppStackContext'
import { usePostActionNavigation } from '../hooks/usePostActionNavigation'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { readOpportunityCompanyName } from '../lib/opportunityCardModel'
import { useOpportunityDetailQuery } from '../hooks/useOpportunityDetailQuery'
import { useOpportunityMutations } from '../hooks/useOpportunityMutations'
import { useReferralRequestMutations } from '../hooks/useReferralRequestMutations'
import { toast } from './AppToaster'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppCard } from './ui/AppCard'
import { AppButton } from './ui/AppButton'
import { AppTextarea } from './ui/AppInput'
import { AppPolicyHint } from './ui/AppPolicyHint'
import { EmptyState, ErrorState } from './StatusPanels'
import { OpportunityDetailSkeleton } from './skeletons/OpportunityDetailSkeleton'
import { OpportunityCardDetails } from './OpportunityCardDetails'
import { OpportunityMatchHighlight } from './OpportunityMatchHighlight'
import { StatusBadge } from './ui/StatusBadge'
import { OPPORTUNITY_MY_REQUEST_BADGE_LABELS, UI_ERRORS } from '../lib/uiLabels'
import {
  ReferralMatchingDataRequiredHintView,
  SentReferralRequestHintView,
} from './ui/PolicyHintViews'

type OpportunityDetailScreenProps = {
  opportunityId: string
  perspective: AppPerspective
}

export const OpportunityDetailScreen: React.FC<OpportunityDetailScreenProps> = ({
  opportunityId,
  perspective,
}) => {
  const { readonly } = useHubConfig()
  const policies = useHubPolicies()
  const { session } = useAppSession()
  const { pop, push } = useAppStackContext()
  const navigateAfter = usePostActionNavigation()
  const [requestMessage, setRequestMessage] = useState('')
  const hasMatchingData = hasMatchingProfileData(session?.profile)

  const { data: item, isLoading, isError, error, refetch } = useOpportunityDetailQuery(
    opportunityId,
    perspective,
  )
  const { deleteMutation } = useOpportunityMutations()
  const { createMutation } = useReferralRequestMutations()
  const isDeleting = deleteMutation.isPending
  const isSendingRequest = createMutation.isPending

  useEffect(() => {
    if (isError && !isNotFoundApiError(error)) {
      toast.error(mapApiErrorMessage(error, UI_ERRORS.loadOpportunities))
    }
  }, [error, isError])

  const handleRequestReferral = async () => {
    if (!item) {
      return
    }

    if (!hasMatchingData) {
      toast.error(referralMatchingDataRequiredHint())
      return
    }

    const confirmed = await showTelegramConfirm(confirmReferralRequest(policies))
    if (!confirmed) {
      return
    }

    try {
      const created = await createMutation.mutateAsync({
        opportunityId: item.id,
        message: requestMessage,
      })
      toast.success(APP_TOAST_MESSAGES.requestSent)
      navigateAfter({ type: 'request.created', requestId: created.id })
    } catch (err) {
      toast.error(mapApiErrorMessage(err, APP_TOAST_MESSAGES.requestSendFailed))
    }
  }

  const deleteOpportunity = async () => {
    if (!item) {
      return
    }

    const confirmed = await showTelegramConfirm(confirmDeleteOpportunity(item.title))
    if (!confirmed) {
      return
    }

    try {
      await deleteMutation.mutateAsync(item.id)
      toast.success(APP_TOAST_MESSAGES.opportunityDeleted)
      navigateAfter({ type: 'opportunity.deleted' })
    } catch (err) {
      toast.error(mapApiErrorMessage(err, APP_TOAST_MESSAGES.opportunityDeleteFailed))
    }
  }

  if (isLoading && !item) {
    return (
      <AppStackScreen title="Реф" onBack={pop}>
        <OpportunityDetailSkeleton />
      </AppStackScreen>
    )
  }

  if (isError && isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Реф" onBack={pop}>
        <EmptyState message="Реф не найден" icon="Briefcase" />
      </AppStackScreen>
    )
  }

  if (isError && !isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Реф" onBack={pop}>
        <ErrorState
          message={mapApiErrorMessage(error, UI_ERRORS.loadOpportunities)}
          onRetry={() => void refetch()}
        />
      </AppStackScreen>
    )
  }

  if (!item) {
    return (
      <AppStackScreen title="Реф" onBack={pop}>
        <EmptyState message="Реф не найден" icon="Briefcase" />
      </AppStackScreen>
    )
  }

  const requestStatus: Exclude<ReferralRequestStatus, 'withdrawn'> | null =
    item.myRequestStatus && item.myRequestStatus !== 'withdrawn' ? item.myRequestStatus : null
  const isOwner = item.isOwner === true
  const canRequest = !isOwner && canSendReferralRequest(item.myRequestStatus)

  return (
    <AppStackScreen title="Реф" onBack={pop}>
      <div className="space-y-4">
        <AppCard
          title={item.title}
          meta={readOpportunityCompanyName(item)}
          timestamps={readRecordTimestamps(item)}
          badge={
            <div className="flex flex-col items-end gap-1">
              {isOwner ? <StatusBadge kind="opportunity" status={item.status} /> : null}
              {item.matchScore ? (
                <OpportunityMatchHighlight matchScore={item.matchScore} variant="full" />
              ) : null}
              {requestStatus ? (
                <StatusBadge
                  kind="request"
                  status={requestStatus}
                  label={OPPORTUNITY_MY_REQUEST_BADGE_LABELS[requestStatus]}
                />
              ) : null}
            </div>
          }
        >
          <OpportunityCardDetails
            opportunity={item}
            showReferrer={!isOwner}
            matchedFields={item.matchedFields}
            matchedSkillIds={item.matchedSkillIds}
          />
        </AppCard>

        {isOwner ? (
          <div className="flex flex-wrap gap-2">
            <AppButton
              variant="secondary"
              icon="Pencil"
              onClick={() => push({ id: 'opportunity-form', opportunityId: item.id })}
            >
              Редактировать
            </AppButton>
            <AppButton
              variant="ghost"
              icon="Trash2"
              className="text-danger hover:bg-danger/10"
              loading={isDeleting}
              disabled={isDeleting}
              onClick={() => void deleteOpportunity()}
            >
              Удалить
            </AppButton>
          </div>
        ) : null}

        {canRequest ? (
          <AppCard className="space-y-3">
            {hasMatchingData ? (
              <AppPolicyHint>{referralRequestHint(policies)}</AppPolicyHint>
            ) : (
              <AppPolicyHint>
                <ReferralMatchingDataRequiredHintView />
              </AppPolicyHint>
            )}
            <AppTextarea
              label="Сообщение рефереру"
              value={requestMessage}
              maxLength={policies.content.requestMessage}
              disabled={!hasMatchingData || readonly || isSendingRequest}
              onChange={(event) => setRequestMessage(event.target.value)}
              placeholder="Короткий pitch для реферера"
              className="min-h-16 text-sm"
            />
            <AppButton
              icon="Send"
              loading={isSendingRequest}
              disabled={!hasMatchingData || readonly || isSendingRequest}
              onClick={() => void handleRequestReferral()}
            >
              Хочу реф
            </AppButton>
          </AppCard>
        ) : !isOwner ? (
          <AppPolicyHint>
            <SentReferralRequestHintView />
          </AppPolicyHint>
        ) : null}
      </div>
    </AppStackScreen>
  )
}
