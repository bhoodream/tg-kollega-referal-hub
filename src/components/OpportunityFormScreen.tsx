import React, { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import type { OpportunityStatus } from '../lib/types'
import { showTelegramConfirm } from '../lib/telegramChrome'
import { APP_TOAST_MESSAGES } from '../lib/toastMessages'
import {
  confirmPublishOpportunity,
  publishOpportunityHint,
} from '../lib/policyHintLabels'
import { readOpportunityDictionarySeed, readOpportunitySkillSeeds } from '../lib/dictionarySeed'
import { useHubConfig, useHubPolicies } from '../context/HubConfigContext'
import { useAppStackContext } from '../context/AppStackContext'
import { usePostActionNavigation } from '../hooks/usePostActionNavigation'
import { OPPORTUNITY_STATUSES } from '../lib/opportunityCardModel'
import { OPPORTUNITY_STATUS_LABELS } from '../lib/uiLabels'
import {
  emptyOpportunityFormValues,
  opportunityCardToFormValues,
  opportunityFormValuesToMutationBody,
  type OpportunityFormValues,
} from '../lib/opportunityFormSchema'
import { useOpportunityDetailQuery } from '../hooks/useOpportunityDetailQuery'
import { useOpportunityMutations } from '../hooks/useOpportunityMutations'
import { DictionarySelect } from './DictionarySelect'
import { MultiDictionarySelect } from './MultiDictionarySelect'
import { OpportunityFormSkeleton } from './skeletons/OpportunityFormSkeleton'
import { toast } from './AppToaster'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppCard } from './ui/AppCard'
import { AppButton } from './ui/AppButton'
import { AppInput, AppTextarea } from './ui/AppInput'
import { AppSelect } from './ui/AppSelect'
import { focusFirstFormError } from '../lib/focusFirstFormError'
import { FORM_VALIDATION_MESSAGES } from '../lib/formValidationMessages'
import {
  validateOptionalHttpsUrlField,
  validateRequiredText,
  validateSkillIdsField,
} from '../lib/fieldValidation'
import { AppPolicyHint } from './ui/AppPolicyHint'

type OpportunityFormScreenProps = {
  opportunityId?: string
}

export const OpportunityFormScreen: React.FC<OpportunityFormScreenProps> = ({ opportunityId }) => {
  const { readonly } = useHubConfig()
  const policies = useHubPolicies()
  const { pop, entries } = useAppStackContext()
  const navigateAfter = usePostActionNavigation()
  const [editingOriginalStatus, setEditingOriginalStatus] = useState<OpportunityStatus | null>(null)
  const hydratedOpportunityId = useRef<string | null>(null)
  const isEditing = Boolean(opportunityId)

  const { data: opportunity, isLoading } = useOpportunityDetailQuery(
    opportunityId,
    'referrer',
  )
  const { createMutation, updateMutation } = useOpportunityMutations()
  const isSaving = createMutation.isPending || updateMutation.isPending

  const { control, handleSubmit, reset, watch } = useForm<OpportunityFormValues>({
    defaultValues: emptyOpportunityFormValues(),
    shouldFocusError: true,
  })

  const status = watch('status')

  useEffect(() => {
    hydratedOpportunityId.current = null
  }, [opportunityId])

  useEffect(() => {
    if (!opportunity || !opportunityId || hydratedOpportunityId.current === opportunityId) {
      return
    }
    reset(opportunityCardToFormValues(opportunity))
    setEditingOriginalStatus(opportunity.status)
    hydratedOpportunityId.current = opportunityId
  }, [opportunity, opportunityId, reset])

  const onSubmit = handleSubmit(async (values) => {
    const isFirstPublish =
      values.status === 'published' && editingOriginalStatus !== 'published'

    if (isFirstPublish) {
      const confirmed = await showTelegramConfirm(confirmPublishOpportunity(policies))
      if (!confirmed) {
        return
      }
    }

    const body = opportunityFormValuesToMutationBody(values)

    try {
      if (isEditing && opportunityId) {
        await updateMutation.mutateAsync({ id: opportunityId, body })
        toast.success(APP_TOAST_MESSAGES.opportunityUpdated)
        navigateAfter({ type: 'opportunity.updated', fromStack: entries })
      } else {
        const created = await createMutation.mutateAsync(body)
        toast.success(
          values.status === 'published'
            ? APP_TOAST_MESSAGES.opportunityPublished
            : APP_TOAST_MESSAGES.opportunityUpdated,
        )
        navigateAfter({
          type: 'opportunity.created',
          opportunityId: created.id,
          status: values.status,
        })
      }
    } catch (err) {
      toast.error(
        mapApiErrorMessage(
          err,
          isEditing
            ? APP_TOAST_MESSAGES.opportunityUpdateFailed
            : APP_TOAST_MESSAGES.opportunityPublishFailed,
        ),
      )
    }
  }, focusFirstFormError)

  if (isEditing && !isLoading && opportunity && opportunity.isOwner !== true) {
    return (
      <AppStackScreen title="Редактирование" onBack={pop}>
        <AppCard>
          <p className="text-sm text-ink-muted">Нет доступа к редактированию этого рефа</p>
        </AppCard>
      </AppStackScreen>
    )
  }

  return (
    <AppStackScreen title={isEditing ? 'Редактирование' : 'Новый реф'} onBack={pop}>
      {isEditing && isLoading ? (
        <AppCard>
          <OpportunityFormSkeleton />
        </AppCard>
      ) : (
        <AppCard className="space-y-3">
          {editingOriginalStatus !== 'published' ? (
            <AppPolicyHint>{publishOpportunityHint(policies)}</AppPolicyHint>
          ) : null}
          <Controller
            name="title"
            control={control}
            rules={{ validate: validateRequiredText }}
            render={({ field, fieldState }) => (
              <AppInput
                {...field}
                label="Заголовок"
                error={fieldState.error?.message}
                maxLength={policies.content.title}
                disabled={readonly || isSaving}
                placeholder="Например: Senior Frontend"
              />
            )}
          />
          <Controller
            name="companyId"
            control={control}
            rules={{ validate: validateRequiredText }}
            render={({ field, fieldState }) => (
              <DictionarySelect
                ref={field.ref}
                type="companies"
                label="Компания"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                creatable
                disabled={isSaving}
                seedItems={opportunity ? readOpportunityDictionarySeed(opportunity, 'company') : []}
              />
            )}
          />
          <Controller
            name="roleId"
            control={control}
            render={({ field }) => (
              <DictionarySelect
                type="roles"
                label="Роль"
                value={field.value}
                onChange={field.onChange}
                disabled={isSaving}
                seedItems={opportunity ? readOpportunityDictionarySeed(opportunity, 'role') : []}
              />
            )}
          />
          <Controller
            name="gradeId"
            control={control}
            render={({ field }) => (
              <DictionarySelect
                type="grades"
                label="Грейд"
                value={field.value}
                onChange={field.onChange}
                disabled={isSaving}
                seedItems={opportunity ? readOpportunityDictionarySeed(opportunity, 'grade') : []}
              />
            )}
          />
          <Controller
            name="locationId"
            control={control}
            render={({ field }) => (
              <DictionarySelect
                type="locations"
                label="Рынок"
                value={field.value}
                onChange={field.onChange}
                disabled={isSaving}
                seedItems={opportunity ? readOpportunityDictionarySeed(opportunity, 'location') : []}
              />
            )}
          />
          <Controller
            name="workFormatId"
            control={control}
            render={({ field }) => (
              <DictionarySelect
                type="workFormats"
                label="Формат работы"
                value={field.value}
                onChange={field.onChange}
                disabled={isSaving}
                seedItems={opportunity ? readOpportunityDictionarySeed(opportunity, 'work_format') : []}
              />
            )}
          />
          <Controller
            name="skillIds"
            control={control}
            rules={{
              validate: (value) => validateSkillIdsField(value, policies.content.skillsCount),
            }}
            render={({ field, fieldState }) => (
              <MultiDictionarySelect
                ref={field.ref}
                type="skills"
                label="Скиллы"
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                creatable
                disabled={isSaving}
                seedItems={opportunity ? readOpportunitySkillSeeds(opportunity) : []}
              />
            )}
          />
          <Controller
            name="referralBonus"
            control={control}
            render={({ field }) => (
              <AppInput
                label="Реферальный бонус"
                value={field.value}
                maxLength={policies.content.referralBonus}
                disabled={readonly || isSaving}
                onChange={field.onChange}
                placeholder="Например: 50 000 ₽"
              />
            )}
          />
          <Controller
            name="interviewNotes"
            control={control}
            render={({ field }) => (
              <AppTextarea
                label="Инсайды по интервью"
                value={field.value}
                maxLength={policies.content.interviewNotes}
                disabled={readonly || isSaving}
                onChange={field.onChange}
                placeholder="Что спрашивают, как устроен процесс"
              />
            )}
          />
          <Controller
            name="vacancyUrl"
            control={control}
            rules={{
              validate: (value) =>
                validateOptionalHttpsUrlField(
                  value,
                  FORM_VALIDATION_MESSAGES.vacancyUrlLabel,
                  policies.content.url,
                ),
            }}
            render={({ field, fieldState }) => (
              <AppInput
                {...field}
                label="Ссылка на вакансию"
                error={fieldState.error?.message}
                maxLength={policies.content.url}
                disabled={readonly || isSaving}
                placeholder="https://"
              />
            )}
          />
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <AppSelect
                label="Статус"
                value={field.value}
                disabled={readonly || isSaving}
                onChange={(event) => field.onChange(event.target.value as OpportunityStatus)}
              >
                {OPPORTUNITY_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {OPPORTUNITY_STATUS_LABELS[option]}
                  </option>
                ))}
              </AppSelect>
            )}
          />
          <div className="flex flex-wrap gap-2">
            <AppButton
              icon={isEditing ? 'CheckCircle2' : 'Send'}
              loading={isSaving}
              disabled={isSaving}
              onClick={() => void onSubmit()}
            >
              {isEditing ? 'Сохранить' : status === 'published' ? 'Опубликовать' : 'Сохранить'}
            </AppButton>
            <AppButton variant="ghost" icon="X" disabled={isSaving} onClick={pop}>
              Отмена
            </AppButton>
          </div>
        </AppCard>
      )}
    </AppStackScreen>
  )
}
