import React, { useEffect } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { isNotFoundApiError } from '../lib/isNotFoundApiError'
import { readMemberHasCvFile } from '../lib/memberDirectoryCv'
import { openExternalLink } from '../lib/telegramChrome'
import { useHubConfig } from '../context/HubConfigContext'
import { readConfiguredCvHosts, readOpenableCvUrl } from '../lib/cvUrlAllowlist'
import {
  readMemberDirectorySubtitle,
  readMemberDirectoryTitle,
  readMemberDirectoryUsername,
  readMemberProfileCompanyLabel,
  readMemberProfileGradeLabel,
  readMemberProfileLocationLabel,
  readMemberProfileRoleLabel,
  readMemberProfileSkillNames,
  readMemberProfileWorkFormatLabel,
} from '../lib/memberDirectoryMeta'
import { readMemberDetailIdentitySignals } from '../lib/memberIdentitySignals'
import { formatExperienceYears } from '../lib/formatExperienceYears'
import { hasMatchingProfileData } from '../lib/matchingProfile'
import { UI_ERRORS } from '../lib/uiLabels'
import { sameRelationId } from '../lib/relationId'
import { useAppSession } from '../context/AppSessionContext'
import { useAppStackContext } from '../context/AppStackContext'
import { useMemberDetailQuery } from '../hooks/useMemberDetailQuery'
import { toast } from './AppToaster'
import { AppStackScreen } from './ui/AppStackScreen'
import { AppCard } from './ui/AppCard'
import { AppButton } from './ui/AppButton'
import { AppSection } from './ui/AppSection'
import { EmptyState, ErrorState } from './StatusPanels'
import { MemberDetailSkeleton } from './skeletons/MemberDetailSkeleton'
import { MemberAvatar } from './MemberAvatar'
import { MemberIdentityBadges } from './MemberIdentityBadges'
import { FeedbackListRow } from './FeedbackListRow'
import { OpportunityCatalogRowTrailing } from './OpportunityCatalogRowTrailing'
import { OpportunityListRow } from './OpportunityListRow'

type MemberDetailScreenProps = {
  memberId: string
}

const DetailField: React.FC<{ label: string; value: string; href?: string }> = ({
  label,
  value,
  href,
}) => (
  <div>
    <p className="text-xs font-medium text-ink-muted">{label}</p>
    {href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-0.5 block text-sm text-ink underline decoration-ink-muted/50 underline-offset-2"
      >
        {value}
      </a>
    ) : (
      <p className="mt-0.5 text-sm text-ink">{value}</p>
    )}
  </div>
)

const readOpenableProfileUrl = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) {
    return null
  }
  try {
    return new URL(trimmed).protocol === 'https:' ? trimmed : null
  } catch {
    return null
  }
}

const readCvUrlHost = (value: string): string => {
  try {
    return new URL(value).hostname
  } catch {
    return value
  }
}

export const MemberDetailScreen: React.FC<MemberDetailScreenProps> = ({ memberId }) => {
  const { pop, push } = useAppStackContext()
  const { allowedCvHosts } = useHubConfig()
  const { session } = useAppSession()
  const { data: entry, isLoading, isError, error, refetch } = useMemberDetailQuery(memberId)

  useEffect(() => {
    if (isError && !isNotFoundApiError(error)) {
      toast.error(mapApiErrorMessage(error, UI_ERRORS.loadMembers))
    }
  }, [error, isError])

  if (isLoading && !entry) {
    return (
      <AppStackScreen title="Участник" onBack={pop}>
        <MemberDetailSkeleton />
      </AppStackScreen>
    )
  }

  if (isError && isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Участник" onBack={pop}>
        <EmptyState message="Участник не найден" icon="Users" />
      </AppStackScreen>
    )
  }

  if (isError && !isNotFoundApiError(error)) {
    return (
      <AppStackScreen title="Участник" onBack={pop}>
        <ErrorState
          message={mapApiErrorMessage(error, UI_ERRORS.loadMembers)}
          onRetry={() => void refetch()}
        />
      </AppStackScreen>
    )
  }

  if (!entry) {
    return (
      <AppStackScreen title="Участник" onBack={pop}>
        <EmptyState message="Участник не найден" icon="Users" />
      </AppStackScreen>
    )
  }

  const profile = entry.profile
  const username = readMemberDirectoryUsername(entry)
  const identitySignals = readMemberDetailIdentitySignals(entry)
  const roleLabel = readMemberProfileRoleLabel(profile)
  const companyLabel = readMemberProfileCompanyLabel(profile)
  const gradeLabel = readMemberProfileGradeLabel(profile)
  const locationLabel = readMemberProfileLocationLabel(profile)
  const workFormatLabel = readMemberProfileWorkFormatLabel(profile)
  const skillNames = readMemberProfileSkillNames(profile)
  const hasCvFile = readMemberHasCvFile(entry)
  const openableCvUrl = readOpenableCvUrl(profile?.cv_url, readConfiguredCvHosts(allowedCvHosts))
  const openableProfileUrl = profile ? readOpenableProfileUrl(profile.profile_url) : null
  const hasOpportunities = entry.opportunities.length > 0
  const hasFeedback = entry.feedback.length > 0
  const isOwnProfile = session?.member
    ? sameRelationId(session.member.id, entry.member.id)
    : false
  const hasMatchingData = hasMatchingProfileData(session?.profile)
  const editButton = isOwnProfile ? (
    <AppButton variant="secondary" icon="Pencil" onClick={() => push({ id: 'profile' })}>
      Редактировать
    </AppButton>
  ) : null

  return (
    <AppStackScreen title={readMemberDirectoryTitle(entry)} onBack={pop}>
      <div className="space-y-4">
        <AppCard>
          <div className="flex items-start gap-3">
            <MemberAvatar photoUrl={entry.photoUrl} className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold text-ink">{readMemberDirectoryTitle(entry)}</p>
              {username ? <p className="text-sm text-ink-muted">{username}</p> : null}
              <p className="mt-1 text-sm text-ink-muted">{readMemberDirectorySubtitle(entry)}</p>
              <MemberIdentityBadges variant="detail" {...identitySignals} />
            </div>
          </div>
        </AppCard>

        {profile ? (
          <AppCard title="Профиль">
            <div className="space-y-3">
              <DetailField label="Заголовок" value={profile.headline} />
              {companyLabel ? <DetailField label="Компания" value={companyLabel} /> : null}
              {roleLabel ? <DetailField label="Роль" value={roleLabel} /> : null}
              {gradeLabel ? <DetailField label="Грейд" value={gradeLabel} /> : null}
              {locationLabel ? <DetailField label="Локация" value={locationLabel} /> : null}
              {workFormatLabel ? <DetailField label="Формат работы" value={workFormatLabel} /> : null}
              {profile.experience_years != null ? (
                <DetailField label="Опыт" value={formatExperienceYears(profile.experience_years)} />
              ) : null}
              {skillNames.length ? (
                <DetailField label="Навыки" value={skillNames.join(', ')} />
              ) : null}
              {profile.profile_url ? (
                <DetailField
                  label="Профиль"
                  value={profile.profile_url}
                  href={openableProfileUrl ?? undefined}
                />
              ) : null}
              {hasCvFile && openableCvUrl ? (
                <DetailField label="Резюме" value={readCvUrlHost(openableCvUrl)} href={openableCvUrl} />
              ) : hasCvFile ? (
                <DetailField label="Резюме" value="Ссылка недоступна" />
              ) : null}
              {hasCvFile && openableCvUrl ? (
                <AppButton
                  variant="secondary"
                  icon="ExternalLink"
                  onClick={() => openExternalLink(openableCvUrl)}
                >
                  Открыть резюме
                </AppButton>
              ) : null}
              {editButton}
            </div>
          </AppCard>
        ) : (
          <AppCard title="Профиль">
            <div className="space-y-3">
              <p className="text-sm text-ink-muted">Профиль ещё не заполнен</p>
              {editButton}
            </div>
          </AppCard>
        )}

        {hasOpportunities ? (
          <AppSection icon="Briefcase" title="Рефы">
            {entry.opportunities.map((opportunity) => (
              <OpportunityListRow
                key={opportunity.id}
                opportunity={opportunity}
                trailing={
                  isOwnProfile ? undefined : (
                    <OpportunityCatalogRowTrailing
                      item={opportunity}
                      hasMatchingData={hasMatchingData}
                    />
                  )
                }
                onPress={() => push({ id: 'opportunity', opportunityId: opportunity.id })}
              />
            ))}
          </AppSection>
        ) : null}

        {hasFeedback ? (
          <AppSection icon="MessageSquare" title="Отзывы">
            {entry.feedback.map((feedback) => (
              <FeedbackListRow
                key={feedback.id}
                feedback={feedback}
                subtitleMode="about-me"
                onPress={() => push({ id: 'feedback-detail', feedbackId: feedback.id })}
              />
            ))}
          </AppSection>
        ) : null}
      </div>
    </AppStackScreen>
  )
}
