import React, { useEffect, useMemo, useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import {
  collectReviewedRequestIds,
  pickEligibleRequestId,
  readEligibleRequestOptionLabel,
  readFeedbackRequestTitle,
} from '../lib/feedbackMeta'
import { hasRelationId, resolveRelationId } from '../lib/relationId'
import { feedbackTextHint } from '../lib/policyHintLabels'
import { useHubConfig, useHubPolicies } from '../context/HubConfigContext'
import { useAppSession } from '../context/AppSessionContext'
import { useAppStackContext } from '../context/AppStackContext'
import { APP_TOAST_MESSAGES } from '../lib/toastMessages'
import { UI_ERRORS } from '../lib/uiLabels'
import {
  emptyFeedbackFormValues,
  feedbackToFormValues,
  type FeedbackFormValues,
} from '../lib/feedbackFormSchema'
import { useFeedbackComposeQuery } from '../hooks/useReferralFeedbackQuery'
import { useReferralFeedbackMutations } from '../hooks/useReferralFeedbackMutations'
import { FeedbackComposeSkeleton } from './skeletons/FeedbackComposeSkeleton'
import { toast } from './AppToaster'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppCard } from './ui/AppCard'
import { AppButton } from './ui/AppButton'
import { AppCheckbox } from './ui/AppCheckbox'
import { AppSelect } from './ui/AppSelect'
import { AppTextarea } from './ui/AppInput'
import { AppPolicyHint } from './ui/AppPolicyHint'
import { StarRating } from './ui/StarRating'
import { focusFirstFormError } from '../lib/focusFirstFormError'
import { validateRatingField, validateRequiredText } from '../lib/fieldValidation'

type FeedbackComposeScreenProps = {
  feedbackId?: string
}

export const FeedbackComposeScreen: React.FC<FeedbackComposeScreenProps> = ({ feedbackId }) => {
  const { readonly } = useHubConfig()
  const policies = useHubPolicies()
  const { session } = useAppSession()
  const { pop } = useAppStackContext()
  const isEditing = Boolean(feedbackId)
  const hydratedRef = useRef(false)

  const composeQuery = useFeedbackComposeQuery(feedbackId)
  const { createMutation, updateMutation } = useReferralFeedbackMutations()

  const { control, handleSubmit, reset, watch } = useForm<FeedbackFormValues>({
    defaultValues: emptyFeedbackFormValues(),
    shouldFocusError: true,
  })

  const requestId = watch('requestId')
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  useEffect(() => {
    hydratedRef.current = false
  }, [feedbackId])

  useEffect(() => {
    if (composeQuery.isError) {
      toast.error(mapApiErrorMessage(composeQuery.error, UI_ERRORS.loadRequests))
    }
  }, [composeQuery.error, composeQuery.isError])

  useEffect(() => {
    if (!composeQuery.data || hydratedRef.current) {
      return
    }

    if (composeQuery.data.editingItem) {
      reset(feedbackToFormValues(composeQuery.data.editingItem))
    } else {
      reset({
        ...emptyFeedbackFormValues(),
        requestId: pickEligibleRequestId(composeQuery.data.eligible, ''),
      })
    }
    hydratedRef.current = true
  }, [composeQuery.data, reset])

  const selectableRequests = useMemo(() => {
    if (!composeQuery.data) {
      return []
    }
    const reviewed = collectReviewedRequestIds(composeQuery.data.authored)
    return composeQuery.data.eligible.filter(
      (request) => !hasRelationId(reviewed, request.id),
    )
  }, [composeQuery.data])

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (isEditing && feedbackId) {
        await updateMutation.mutateAsync({
          id: feedbackId,
          body: {
            rating: values.rating,
            text: values.text,
            wouldRecommend: values.wouldRecommend,
          },
        })
        toast.success(APP_TOAST_MESSAGES.feedbackUpdated)
      } else {
        await createMutation.mutateAsync({
          requestId: values.requestId,
          rating: values.rating,
          text: values.text,
          wouldRecommend: values.wouldRecommend,
        })
        toast.success(APP_TOAST_MESSAGES.feedbackSaved)
      }
      pop()
    } catch (err) {
      toast.error(
        mapApiErrorMessage(
          err,
          isEditing
            ? APP_TOAST_MESSAGES.feedbackUpdateFailed
            : APP_TOAST_MESSAGES.feedbackSaveFailed,
        ),
      )
    }
  }, focusFirstFormError)

  if (composeQuery.isLoading) {
    return (
      <AppStackScreen title={isEditing ? 'Редактировать отзыв' : 'Оставить отзыв'} onBack={pop}>
        <AppCard>
          <FeedbackComposeSkeleton />
        </AppCard>
      </AppStackScreen>
    )
  }

  return (
    <AppStackScreen title={isEditing ? 'Редактировать отзыв' : 'Оставить отзыв'} onBack={pop}>
      <AppCard className="space-y-3">
        <AppPolicyHint>{feedbackTextHint(policies)}</AppPolicyHint>
        {!isEditing ? (
          <Controller
            name="requestId"
            control={control}
            rules={{ validate: validateRequiredText }}
            render={({ field, fieldState }) => (
              <AppSelect
                {...field}
                label="Заявка"
                error={fieldState.error?.message}
                disabled={readonly || isSubmitting}
                onChange={(event) => field.onChange(event.target.value)}
              >
                <option value="">Выберите заявку</option>
                {selectableRequests.map((request) => {
                  const optionValue = resolveRelationId(request.id) ?? ''
                  return (
                    <option key={optionValue} value={optionValue}>
                      {session
                        ? readEligibleRequestOptionLabel(request, session.member.id)
                        : readFeedbackRequestTitle(request)}
                    </option>
                  )
                })}
              </AppSelect>
            )}
          />
        ) : null}
        <Controller
          name="rating"
          control={control}
          rules={{ validate: validateRatingField }}
          render={({ field, fieldState }) => (
            <label className="block text-sm">
              <span className="mb-1 block text-ink-muted">Рейтинг</span>
              <StarRating
                ref={field.ref}
                value={field.value}
                readonly={readonly || isSubmitting}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            </label>
          )}
        />
        <Controller
          name="text"
          control={control}
          render={({ field }) => (
            <AppTextarea
              label="Текст отзыва"
              value={field.value}
              maxLength={policies.content.feedbackText}
              disabled={readonly || isSubmitting}
              onChange={field.onChange}
              placeholder="Как прошло взаимодействие?"
            />
          )}
        />
        <Controller
          name="wouldRecommend"
          control={control}
          render={({ field }) => (
            <AppCheckbox
              label="Рекомендую"
              checked={field.value}
              disabled={readonly || isSubmitting}
              onChange={(event) => field.onChange(event.target.checked)}
            />
          )}
        />
        <div className="flex flex-wrap gap-2">
          <AppButton
            icon="Send"
            loading={isSubmitting}
            disabled={readonly || isSubmitting || (!isEditing && !requestId)}
            onClick={() => void onSubmit()}
          >
            {isEditing ? 'Сохранить отзыв' : 'Отправить отзыв'}
          </AppButton>
        </div>
      </AppCard>
    </AppStackScreen>
  )
}
