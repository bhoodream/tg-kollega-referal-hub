import React, { useEffect, useMemo } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { isNotFoundApiError } from '../lib/isNotFoundApiError'
import type { ReferralRequestStatus } from '../lib/types'
import { INACTIVE_REFERRAL_REQUEST_STATUSES } from '../lib/constants'
import { readIncomingRequestMeta, readOutgoingRequestMeta } from '../lib/requestCardMeta'
import { readRecordTimestamps } from '../lib/recordTimestamps'
import { readRequestDetailActions } from '../lib/requestDetailActions'
import {
  OUTGOING_REQUEST_ACTION_CLASS,
  requestActionButtonClass,
} from '../lib/statusStyles'
import { showTelegramConfirm } from '../lib/telegramChrome'
import { APP_TOAST_MESSAGES } from '../lib/toastMessages'
import {
  confirmTerminalRequestStatus,
  confirmWithdrawReferralRequest,
  requestStatusChangeHint,
} from '../lib/policyHintLabels'
import { buildReferrerHrPitch } from '../lib/referrerHrPitch'
import {
  readMemberProfileGradeLabel,
  readMemberProfileRoleLabel,
  readMemberProfileSkillNames,
} from '../lib/memberDirectoryMeta'
import { readOpportunityCompanyName } from '../lib/opportunityCardModel'
import { UI_ERRORS } from '../lib/uiLabels'
import { useAppSession } from '../context/AppSessionContext'
import { useAppStackContext } from '../context/AppStackContext'
import { usePostActionNavigation } from '../hooks/usePostActionNavigation'
import { useReferralRequestDetailQuery } from '../hooks/useReferralRequestsQuery'
import { useReferralRequestMutations } from '../hooks/useReferralRequestMutations'
import { toast } from './AppToaster'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppCard } from './ui/AppCard'
import { AppButton } from './ui/AppButton'
import { AppPolicyHint } from './ui/AppPolicyHint'
import { StatusBadge } from './ui/StatusBadge'
import { EmptyState, ErrorState } from './StatusPanels'
import { RequestDetailSkeleton } from './skeletons/RequestDetailSkeleton'
import { RequestApplicantSection } from './RequestApplicantSection'
import { AppMultilineText } from './ui/AppMultilineText'

const TERMINAL_STATUSES = new Set<ReferralRequestStatus>(INACTIVE_REFERRAL_REQUEST_STATUSES)

type RequestDetailScreenProps = {
  requestId: string
  direction: 'incoming' | 'outgoing'
}

export const RequestDetailScreen: React.FC<RequestDetailScreenProps> = ({
  requestId,
  direction,
}) => {
  const { session } = useAppSession()
  const { pop } = useAppStackContext()
  const navigateAfter = usePostActionNavigation()
  const isIncoming = direction === 'incoming'
  const { data: request, isLoading, isError, error, refetch } = useReferralRequestDetailQuery(
    requestId,
    direction,
  )
  const { updateStatusMutation } = useReferralRequestMutations()
  const isUpdating = updateStatusMutation.isPending

  useEffect(() => {
    if (isError && !isNotFoundApiError(error)) {
      toast.error(mapApiErrorMessage(error, UI_ERRORS.loadRequests))
    }
  }, [error, isError])

  const updateStatus = async (status: ReferralRequestStatus) => {
    if (!request) {
      return
    }

    try {
      await updateStatusMutation.mutateAsync({ id: request.id, status })
      toast.success(
        status === 'withdrawn'
          ? APP_TOAST_MESSAGES.requestWithdrawn
          : APP_TOAST_MESSAGES.requestUpdated,
      )
      navigateAfter({
        type: 'request.statusChanged',
        status,
        direction,
      })
    } catch (err) {
      toast.error(mapApiErrorMessage(err, APP_TOAST_MESSAGES.requestUpdateFailed))
    }
  }

  const handleUpdateStatus = async (status: ReferralRequestStatus) => {
    if (TERMINAL_STATUSES.has(status)) {
      const confirmed = await showTelegramConfirm(confirmTerminalRequestStatus(status))
      if (!confirmed) {
        return
      }
    }

    await updateStatus(status)
  }

  const handleWithdrawRequest = async () => {
    const confirmed = await showTelegramConfirm(confirmWithdrawReferralRequest())
    if (!confirmed) {
      return
    }

    await updateStatus('withdrawn')
  }

  const actions = useMemo(() => {
    if (!request || !session?.member.id) {
      return null
    }
    return readRequestDetailActions(session.member.id, request)
  }, [request, session?.member.id])

  if (isLoading && !request) {
    return (
      <AppStackScreen title="Заявка" onBack={pop}>
        <RequestDetailSkeleton />
      </AppStackScreen>
    )
  }

  if (isError && isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Заявка" onBack={pop}>
        <EmptyState message="Заявка не найдена" icon="Inbox" />
      </AppStackScreen>
    )
  }

  if (isError && !isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Заявка" onBack={pop}>
        <ErrorState
          message={mapApiErrorMessage(error, UI_ERRORS.loadRequests)}
          onRetry={() => void refetch()}
        />
      </AppStackScreen>
    )
  }

  if (!request) {
    return (
      <AppStackScreen title="Заявка" onBack={pop}>
        <EmptyState message="Заявка не найдена" icon="Inbox" />
      </AppStackScreen>
    )
  }

  const title =
    typeof request.opportunity === 'object' ? request.opportunity.title : String(request.opportunity)
  const meta = isIncoming
    ? readIncomingRequestMeta(request)
    : readOutgoingRequestMeta(request)
  const incomingActions = actions?.incomingActions ?? []
  const { canComplete, canWithdraw } = actions?.outgoing ?? {
    canComplete: false,
    canWithdraw: false,
  }
  const showReferrerHint = actions?.actor === 'referrer'

  const handleCopyHrPitch = async () => {
    const profile = typeof request.profile === 'object' ? request.profile : null
    const candidate = typeof request.candidate === 'object' ? request.candidate : null
    const opportunity = typeof request.opportunity === 'object' ? request.opportunity : null
    if (!profile) {
      toast.error(APP_TOAST_MESSAGES.hrPitchCopyFailed)
      return
    }

    const isAnonymous = Boolean(profile.is_anonymous)
    const pitch = buildReferrerHrPitch({
      candidateDisplayName: isAnonymous
        ? `${profile.headline?.trim() || 'Кандидат'} (анонимно)`
        : candidate?.display_name?.trim() || 'Кандидат',
      headline: profile.headline,
      roleName: readMemberProfileRoleLabel(profile),
      gradeName: readMemberProfileGradeLabel(profile),
      skills: readMemberProfileSkillNames(profile),
      experienceYears: profile.experience_years,
      opportunityTitle: title,
      companyName: opportunity ? readOpportunityCompanyName(opportunity) : null,
      message: request.message,
      cvUrl: isAnonymous ? null : profile.cv_url,
      profileUrl: isAnonymous ? null : profile.profile_url,
    })

    try {
      await navigator.clipboard.writeText(pitch)
      toast.success(APP_TOAST_MESSAGES.hrPitchCopied)
    } catch {
      toast.error(APP_TOAST_MESSAGES.hrPitchCopyFailed)
    }
  }

  return (
    <AppStackScreen title="Заявка" onBack={pop}>
      <div className="space-y-4">
        {showReferrerHint ? <AppPolicyHint>{requestStatusChangeHint()}</AppPolicyHint> : null}
        <AppCard
          title={title}
          meta={meta}
          timestamps={readRecordTimestamps(request)}
          badge={<StatusBadge kind="request" status={request.status} />}
        >
          {request.message ? (
            <AppMultilineText className="text-sm text-ink-muted">{request.message}</AppMultilineText>
          ) : null}
        </AppCard>

        {isIncoming ? <RequestApplicantSection request={request} /> : null}

        {isIncoming ? (
          <AppButton variant="secondary" icon="FileText" onClick={() => void handleCopyHrPitch()}>
            Скопировать pitch для HR
          </AppButton>
        ) : null}

        {incomingActions.length ? (
          <div className="flex flex-wrap gap-2">
            {incomingActions.map((action) => (
              <AppButton
                key={action.status}
                variant="ghost"
                icon={action.icon}
                className={requestActionButtonClass(action.tone)}
                loading={isUpdating}
                disabled={isUpdating}
                onClick={() => void handleUpdateStatus(action.status)}
              >
                {action.label}
              </AppButton>
            ))}
          </div>
        ) : null}
        {canComplete || canWithdraw ? (
          <div className="flex flex-wrap gap-2">
            {canComplete ? (
              <AppButton
                variant="ghost"
                icon="CheckCircle2"
                className={OUTGOING_REQUEST_ACTION_CLASS.completed}
                loading={isUpdating}
                disabled={isUpdating}
                onClick={() => void handleUpdateStatus('completed')}
              >
                Отметить завершённой
              </AppButton>
            ) : null}
            {canWithdraw ? (
              <AppButton
                variant="ghost"
                icon="X"
                className={OUTGOING_REQUEST_ACTION_CLASS.withdrawn}
                loading={isUpdating}
                disabled={isUpdating}
                onClick={() => void handleWithdrawRequest()}
              >
                Отозвать
              </AppButton>
            ) : null}
          </div>
        ) : null}
      </div>
    </AppStackScreen>
  )
}
