import React, { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import type { SearchStatus } from '../lib/types'
import { APP_TOAST_MESSAGES } from '../lib/toastMessages'
import { useHubConfig, useHubPolicies } from '../context/HubConfigContext'
import { buildCvUrlHint, isAllowedCvUrl, readConfiguredCvHosts } from '../lib/cvUrlAllowlist'
import { DictionarySelect } from './DictionarySelect'
import { MultiDictionarySelect } from './MultiDictionarySelect'
import { useAppSession } from '../context/AppSessionContext'
import { useAppStackContext } from '../context/AppStackContext'
import { toast } from './AppToaster'
import { AppIcon } from './icons/AppIcon'
import { AppButton } from './ui/AppButton'
import { AppCard } from './ui/AppCard'
import { AppCheckbox } from './ui/AppCheckbox'
import { AppInput } from './ui/AppInput'
import { AppSelect } from './ui/AppSelect'
import { SEARCH_STATUS_LABELS } from '../lib/uiLabels'
import { hasMatchingProfileData } from '../lib/matchingProfile'
import { scrollToElement } from '../lib/scrollToElement'
import { ProfileScreenSkeleton } from './skeletons/ProfileScreenSkeleton'
import { AppStackScreen } from './ui/AppStackScreen'
import { ErrorState } from './StatusPanels'
import { ProfileThemeSettings } from './ProfileThemeSettings'
import {
  emptyProfileFormValues,
  profileFormValuesToMutationBody,
  profileToFormValues,
  type ProfileFormValues,
} from '../lib/profileFormSchema'
import { readProfileDictionarySeed, readProfileSkillSeeds } from '../lib/dictionarySeed'
import { useProfileQuery } from '../hooks/useProfileQuery'
import { useProfileMutations } from '../hooks/useProfileMutation'
import { focusFirstFormError } from '../lib/focusFirstFormError'
import { FORM_VALIDATION_MESSAGES } from '../lib/formValidationMessages'
import {
  validateExperienceYearsField,
  validateMinimumMatchingProfileField,
  validateOptionalHttpsUrlField,
  validateRequiredText,
  validateSkillIdsField,
} from '../lib/fieldValidation'

export const ProfileScreen: React.FC = () => {
  const { readonly, allowedCvHosts } = useHubConfig()
  const policies = useHubPolicies()
  const { session, refresh } = useAppSession()
  const { pop } = useAppStackContext()
  const member = session?.member
  const photoUrl = session?.photoUrl
  const [photoFailed, setPhotoFailed] = useState(false)
  const showPhoto = Boolean(photoUrl) && !photoFailed
  const [matchingFormOpen, setMatchingFormOpen] = useState(false)
  const matchingFormRef = useRef<HTMLDivElement>(null)
  const hydratedProfileId = useRef<string | null>(null)

  const { data: profile, isLoading, isError, error, refetch } = useProfileQuery()
  const { saveMutation } = useProfileMutations()
  const isSaving = saveMutation.isPending

  const { control, handleSubmit, reset, getValues } = useForm<ProfileFormValues>({
    defaultValues: emptyProfileFormValues(),
    shouldFocusError: true,
  })

  const hasMatchingData = hasMatchingProfileData(profile ?? null)
  const shouldShowMatchingForm = hasMatchingData || matchingFormOpen

  useEffect(() => {
    if (!profile) {
      return
    }
    if (hydratedProfileId.current === profile.id) {
      return
    }
    reset(profileToFormValues(profile))
    hydratedProfileId.current = profile.id
  }, [profile, reset])

  useEffect(() => {
    if (matchingFormOpen) {
      scrollToElement(matchingFormRef.current)
    }
  }, [matchingFormOpen])

  const save = handleSubmit(async (values) => {
    if (isError && !profile) {
      return
    }
    try {
      const saved = await saveMutation.mutateAsync(profileFormValuesToMutationBody(values))
      await refresh({ force: true })
      toast.success(APP_TOAST_MESSAGES.profileSaved)
      if (hasMatchingProfileData(saved)) {
        setMatchingFormOpen(true)
      }
    } catch (err) {
      toast.error(mapApiErrorMessage(err, APP_TOAST_MESSAGES.profileSaveFailed))
    }
  }, focusFirstFormError)

  if (isLoading && !profile) {
    return (
      <AppStackScreen title="Профиль" onBack={pop}>
        <ProfileScreenSkeleton />
      </AppStackScreen>
    )
  }

  if (isError && !profile) {
    return (
      <AppStackScreen title="Профиль" onBack={pop}>
        <ErrorState
          message={mapApiErrorMessage(error, 'Не удалось загрузить профиль')}
          onRetry={() => void refetch()}
        />
      </AppStackScreen>
    )
  }

  return (
    <AppStackScreen title="Профиль" onBack={pop}>
      <div className="space-y-4">
        {member ? (
          <AppCard className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent/15 text-accent">
              {showPhoto ? (
                <img
                  src={photoUrl ?? undefined}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={() => setPhotoFailed(true)}
                />
              ) : (
                <AppIcon name="User" size="md" />
              )}
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-base font-semibold text-ink">{member.display_name}</p>
              {member.telegram_username ? (
                <p className="text-sm text-ink-muted">@{member.telegram_username}</p>
              ) : null}
            </div>
          </AppCard>
        ) : null}

        {shouldShowMatchingForm ? (
          <div ref={matchingFormRef}>
            <AppCard className="space-y-3">
              <p className="text-sm font-semibold text-ink">Данные для отклика</p>
              <Controller
                name="headline"
                control={control}
                rules={{
                  validate: (headline) => {
                    const required = validateRequiredText(headline)
                    if (required !== true) {
                      return required
                    }
                    const values = getValues()
                    return validateMinimumMatchingProfileField({
                      headline,
                      roleId: values.roleId,
                      gradeId: values.gradeId,
                      skillIds: values.skillIds,
                    })
                  },
                }}
                render={({ field, fieldState }) => (
                  <AppInput
                    {...field}
                    label="Заголовок профиля"
                    error={fieldState.error?.message}
                    disabled={readonly}
                    maxLength={policies.content.headline}
                    placeholder="Например: Backend-разработчик, 5 лет опыта"
                  />
                )}
              />
              <Controller
                name="companyId"
                control={control}
                render={({ field }) => (
                  <DictionarySelect
                    type="companies"
                    label="Текущая компания"
                    value={field.value}
                    onChange={field.onChange}
                    creatable
                    disabled={readonly || isSaving}
                    seedItems={profile ? readProfileDictionarySeed(profile, 'company') : []}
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
                    disabled={readonly || isSaving}
                    seedItems={profile ? readProfileDictionarySeed(profile, 'role') : []}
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
                    disabled={readonly || isSaving}
                    seedItems={profile ? readProfileDictionarySeed(profile, 'grade') : []}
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
                    disabled={readonly || isSaving}
                    seedItems={profile ? readProfileDictionarySeed(profile, 'location') : []}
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
                    disabled={readonly || isSaving}
                    seedItems={profile ? readProfileDictionarySeed(profile, 'work_format') : []}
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
                    disabled={readonly || isSaving}
                    seedItems={profile ? readProfileSkillSeeds(profile) : []}
                  />
                )}
              />
              <Controller
                name="experienceYears"
                control={control}
                rules={{
                  validate: (value) =>
                    validateExperienceYearsField(value, policies.content.experienceYearsMax),
                }}
                render={({ field, fieldState }) => (
                  <AppInput
                    {...field}
                    label="Лет опыта"
                    error={fieldState.error?.message}
                    disabled={readonly || isSaving}
                    placeholder="Например: 5"
                  />
                )}
              />
              <Controller
                name="cvUrl"
                control={control}
                rules={{
                  validate: (value) => {
                    const httpsCheck = validateOptionalHttpsUrlField(
                      value,
                      FORM_VALIDATION_MESSAGES.cvUrlLabel,
                      policies.content.url,
                    )
                    if (httpsCheck !== true) {
                      return httpsCheck
                    }
                    const trimmed = value.trim()
                    if (
                      trimmed &&
                      !isAllowedCvUrl(trimmed, readConfiguredCvHosts(allowedCvHosts))
                    ) {
                      return buildCvUrlHint()
                    }
                    return true
                  },
                }}
                render={({ field, fieldState }) => (
                  <div>
                    <AppInput
                      {...field}
                      label="Ссылка на резюме"
                      error={fieldState.error?.message}
                      disabled={readonly || isSaving}
                      maxLength={policies.content.url}
                      placeholder="https:// (опционально)"
                    />
                    <p className="mt-1 text-xs text-ink-muted">{buildCvUrlHint()}</p>
                  </div>
                )}
              />
              <Controller
                name="profileUrl"
                control={control}
                rules={{
                  validate: (value) =>
                    validateOptionalHttpsUrlField(
                      value,
                      FORM_VALIDATION_MESSAGES.profileUrlLabel,
                      policies.content.url,
                    ),
                }}
                render={({ field, fieldState }) => (
                  <AppInput
                    {...field}
                    label="Ссылка на портфолио"
                    error={fieldState.error?.message}
                    disabled={readonly || isSaving}
                    maxLength={policies.content.url}
                    placeholder="https:// (опционально)"
                  />
                )}
              />
              <Controller
                name="isAnonymous"
                control={control}
                render={({ field }) => (
                  <AppCheckbox
                    label="Анонимно"
                    checked={field.value}
                    disabled={readonly}
                    onChange={(event) => field.onChange(event.target.checked)}
                  />
                )}
              />
              <Controller
                name="searchStatus"
                control={control}
                render={({ field }) => (
                  <div>
                    <AppSelect
                      label="Статус в хабе"
                      value={field.value}
                      disabled={readonly}
                      onChange={(event) => field.onChange(event.target.value as SearchStatus)}
                    >
                      <option value="hired">{SEARCH_STATUS_LABELS.hired}</option>
                      <option value="active">{SEARCH_STATUS_LABELS.active}</option>
                      <option value="passive">{SEARCH_STATUS_LABELS.passive}</option>
                      <option value="hiring">{SEARCH_STATUS_LABELS.hiring}</option>
                    </AppSelect>
                    <p className="mt-1 text-xs text-ink-muted">
                      Выберите «В поиске», «Открыт к предложениям» или «Нанимаю», если хотите быть
                      заметнее в каталоге участников.
                    </p>
                  </div>
                )}
              />
              <AppButton icon="CheckCircle2" loading={isSaving} disabled={isSaving} onClick={() => void save()}>
                Сохранить
              </AppButton>
            </AppCard>
          </div>
        ) : (
          <AppButton icon="Plus" onClick={() => setMatchingFormOpen(true)}>
            Добавить данные для отклика
          </AppButton>
        )}

        <ProfileThemeSettings />
      </div>
    </AppStackScreen>
  )
}
