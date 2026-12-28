import React from 'react'
import type { AppIconName } from '../lib/appIconName'
import { openExternalLink } from '../lib/telegramChrome'
import type { OpportunityMatchedFields } from '../lib/opportunityMatch'
import { EMPTY_MATCHED_FIELDS } from '../lib/opportunityMatch'
import type { DictionaryItem, TrMember, TrOpportunity } from '../lib/types'
import { normalizeSkills } from '../lib/utils'
import { AppIcon } from './icons/AppIcon'
import { AppMultilineText } from './ui/AppMultilineText'

type OpportunityCardDetailsProps = {
  opportunity: TrOpportunity
  showReferrer?: boolean
  matchedFields?: OpportunityMatchedFields
  matchedSkillIds?: string[]
}

type DetailFactProps = {
  icon: AppIconName
  children: React.ReactNode
}

const ICON_SLOT_CLASS = 'inline-flex h-4 w-3 shrink-0 items-center justify-center'
const DETAIL_TEXT_CLASS = 'min-w-0 text-xs leading-4 text-ink'
const DETAIL_MUTED_TEXT_CLASS = 'min-w-0 text-xs leading-4 text-ink-muted'
const ICON_CLASS = 'text-accent/75'
const TAG_BASE_CLASS =
  'inline-flex h-5 max-w-full items-center gap-1 rounded-full pl-1.5 pr-2 text-xs leading-none'

const readDictionaryName = (value: string | DictionaryItem | null | undefined): string | null => {
  if (!value) {
    return null
  }

  const name = typeof value === 'string' ? value : value.name
  return name?.trim() ? name : null
}

const readReferrerName = (referrer: string | TrMember | null | undefined): string | null => {
  if (!referrer || typeof referrer === 'string') {
    return null
  }

  return referrer.display_name?.trim() ? referrer.display_name : null
}

const IconSlot: React.FC<{ icon: AppIconName }> = ({ icon }) => (
  <span className={ICON_SLOT_CLASS}>
    <AppIcon name={icon} size="xs" className={ICON_CLASS} />
  </span>
)

const DetailFact: React.FC<DetailFactProps> = ({ icon, children }) => (
  <span className="inline-flex max-w-full min-w-0 items-center gap-1.5">
    <IconSlot icon={icon} />
    <span className={`truncate ${DETAIL_TEXT_CLASS}`}>{children}</span>
  </span>
)

const DetailBlock: React.FC<{
  icon: AppIconName
  children: React.ReactNode
  muted?: boolean
  className?: string
}> = ({ icon, children, muted = false, className = '' }) => (
  <div className={`flex min-w-0 items-start gap-1.5 ${className}`.trim()}>
    <IconSlot icon={icon} />
    <div className={`min-w-0 flex-1 ${muted ? DETAIL_MUTED_TEXT_CLASS : DETAIL_TEXT_CLASS}`}>
      {children}
    </div>
  </div>
)

const DetailTag: React.FC<{ icon: AppIconName; matched: boolean; children: React.ReactNode }> = ({
  icon,
  matched,
  children,
}) => (
  <span className={`${TAG_BASE_CLASS} ${matched ? 'opportunity-match-tag' : 'opportunity-detail-tag'}`}>
    <AppIcon
      name={icon}
      size="xs"
      className={`shrink-0 ${matched ? 'opacity-90' : 'opacity-50'}`}
    />
    <span className="min-w-0 truncate">{children}</span>
  </span>
)

export const OpportunityCardDetails: React.FC<OpportunityCardDetailsProps> = ({
  opportunity,
  showReferrer = false,
  matchedFields = EMPTY_MATCHED_FIELDS,
  matchedSkillIds = [],
}) => {
  const skills = normalizeSkills(opportunity.skills)
  const role = readDictionaryName(opportunity.role)
  const grade = readDictionaryName(opportunity.grade)
  const location = readDictionaryName(opportunity.location)
  const workFormat = readDictionaryName(opportunity.work_format)
  const referrer = showReferrer ? readReferrerName(opportunity.referrer) : null
  const matchedSkillSet = new Set(matchedSkillIds)
  const hasMetaTags = Boolean(role || grade || location || workFormat)
  const hasExtraFacts = Boolean(opportunity.referral_bonus || referrer)
  const hasNotesOrUrl = Boolean(opportunity.interview_notes || opportunity.vacancy_url)

  return (
    <div className="space-y-2">
      {hasMetaTags || skills.length ? (
        <div className="space-y-1.5">
          {hasMetaTags ? (
            <div className="flex flex-wrap gap-1">
              {role ? (
                <DetailTag icon="Briefcase" matched={matchedFields.role}>
                  {role}
                </DetailTag>
              ) : null}
              {grade ? (
                <DetailTag icon="Award" matched={matchedFields.grade}>
                  {grade}
                </DetailTag>
              ) : null}
              {location ? (
                <DetailTag icon="MapPin" matched={matchedFields.location}>
                  {location}
                </DetailTag>
              ) : null}
              {workFormat ? (
                <DetailTag icon="Building2" matched={matchedFields.workFormat}>
                  {workFormat}
                </DetailTag>
              ) : null}
            </div>
          ) : null}
          {skills.length ? (
            <div className="flex flex-wrap gap-1">
              {skills.map((skill) => (
                <DetailTag key={skill.id} icon="Sparkles" matched={matchedSkillSet.has(skill.id)}>
                  {skill.name}
                </DetailTag>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {hasExtraFacts ? (
        <div
          className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${
            hasMetaTags || skills.length ? 'border-t border-border/20 pt-2' : ''
          }`.trim()}
        >
          {opportunity.referral_bonus ? (
            <DetailFact icon="Gift">{opportunity.referral_bonus}</DetailFact>
          ) : null}
          {referrer ? <DetailFact icon="User">{referrer}</DetailFact> : null}
        </div>
      ) : null}

      {hasNotesOrUrl ? (
        <div
          className={`space-y-1.5 ${
            hasMetaTags || skills.length || hasExtraFacts ? 'border-t border-border/20 pt-2' : ''
          }`.trim()}
        >
          {opportunity.interview_notes ? (
            <DetailBlock icon="MessageSquare" muted>
              <AppMultilineText>{opportunity.interview_notes}</AppMultilineText>
            </DetailBlock>
          ) : null}
          {opportunity.vacancy_url ? (
            <button
              type="button"
              onClick={() => openExternalLink(opportunity.vacancy_url!)}
              className="inline-flex h-4 items-center gap-1.5 text-xs font-medium leading-4 text-accent"
            >
              <IconSlot icon="ExternalLink" />
              <span className="underline underline-offset-2">Вакансия</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
