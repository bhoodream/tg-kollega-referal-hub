import React from 'react'
import type { TrReferralRequest } from '../lib/types'
import {
  readMemberProfileCompanyLabel,
  readMemberProfileGradeLabel,
  readMemberProfileLocationLabel,
  readMemberProfileRoleLabel,
  readMemberProfileSkillNames,
  readMemberProfileWorkFormatLabel,
} from '../lib/memberDirectoryMeta'
import { formatExperienceYears } from '../lib/formatExperienceYears'
import { resolveRelationId } from '../lib/relationId'
import { useAppStackContext } from '../context/AppStackContext'
import { AppCard } from './ui/AppCard'
import { AppButton } from './ui/AppButton'
import { AppHeaderBadge } from './ui/AppHeaderBadge'
import { MemberAvatar } from './MemberAvatar'
import { MemberIdentityBadges } from './MemberIdentityBadges'
import { openExternalLink } from '../lib/telegramChrome'
import { useHubConfig } from '../context/HubConfigContext'
import { readConfiguredCvHosts, readOpenableCvUrl } from '../lib/cvUrlAllowlist'

type RequestApplicantSectionProps = {
  request: TrReferralRequest
}

const DetailField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-xs font-medium text-ink-muted">{label}</p>
    <p className="mt-0.5 text-sm text-ink">{value}</p>
  </div>
)

export const RequestApplicantSection: React.FC<RequestApplicantSectionProps> = ({ request }) => {
  const { push } = useAppStackContext()
  const { allowedCvHosts } = useHubConfig()
  const profile = typeof request.profile === 'object' ? request.profile : null
  const candidate = typeof request.candidate === 'object' ? request.candidate : null

  if (!profile) {
    return null
  }

  const isAnonymous = Boolean(profile.is_anonymous)
  const memberId = candidate ? resolveRelationId(candidate.id) : resolveRelationId(profile.member)
  const photoUrl = isAnonymous ? null : (candidate?.photo_url ?? null)
  const title = isAnonymous
    ? `${profile.headline?.trim() || 'Участник'} (анонимно)`
    : candidate?.display_name?.trim() || 'Участник'
  const username =
    !isAnonymous && candidate?.telegram_username ? `@${candidate.telegram_username}` : null
  const companyLabel = readMemberProfileCompanyLabel(profile)
  const roleLabel = readMemberProfileRoleLabel(profile)
  const gradeLabel = readMemberProfileGradeLabel(profile)
  const locationLabel = readMemberProfileLocationLabel(profile)
  const workFormatLabel = readMemberProfileWorkFormatLabel(profile)
  const skillNames = readMemberProfileSkillNames(profile)
  const cvUrl = !isAnonymous
    ? readOpenableCvUrl(profile.cv_url, readConfiguredCvHosts(allowedCvHosts))
    : null
  const hasCvFile = Boolean(cvUrl)

  return (
    <AppCard title="Соискатель">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <MemberAvatar photoUrl={photoUrl} className="h-14 w-14" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-ink">{title}</p>
            {username ? <p className="text-sm text-ink-muted">{username}</p> : null}
            {profile.headline ? (
              <p className="mt-1 text-sm text-ink-muted">{profile.headline}</p>
            ) : null}
            {isAnonymous ? (
              <div className="mt-2">
                <AppHeaderBadge label="Анонимно" tone="muted" icon="Eye" variant="pill" size="chrome" />
              </div>
            ) : (
              <MemberIdentityBadges
                variant="detail"
                searchStatus={profile.search_status}
                hasCvFile={hasCvFile}
                hasFeedback={false}
                hasOpportunities={false}
                hasContribution={false}
                hasStarsDonation={false}
                inactiveLabel={null}
              />
            )}
          </div>
        </div>

        <div className="space-y-3">
          {companyLabel ? <DetailField label="Компания" value={companyLabel} /> : null}
          {roleLabel ? <DetailField label="Роль" value={roleLabel} /> : null}
          {gradeLabel ? <DetailField label="Грейд" value={gradeLabel} /> : null}
          {locationLabel ? <DetailField label="Локация" value={locationLabel} /> : null}
          {workFormatLabel ? <DetailField label="Формат работы" value={workFormatLabel} /> : null}
          {profile.experience_years != null ? (
            <DetailField label="Опыт" value={formatExperienceYears(profile.experience_years)} />
          ) : null}
          {skillNames.length ? <DetailField label="Навыки" value={skillNames.join(', ')} /> : null}
        </div>

        {cvUrl ? (
          <AppButton variant="secondary" icon="ExternalLink" onClick={() => openExternalLink(cvUrl)}>
            Открыть резюме
          </AppButton>
        ) : null}

        {!isAnonymous && memberId ? (
          <AppButton variant="ghost" icon="User" onClick={() => push({ id: 'member', memberId })}>
            Профиль участника
          </AppButton>
        ) : null}
      </div>
    </AppCard>
  )
}
