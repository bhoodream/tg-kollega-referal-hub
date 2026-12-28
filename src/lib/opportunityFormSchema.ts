import type { OpportunityStatus } from './types'
import { resolveRelationId } from './relationId'
import { resolveSkillIds } from './utils'
import type { OpportunityCard } from './opportunityCardModel'

export type OpportunityFormValues = {
  title: string
  companyId: string
  roleId: string
  gradeId: string
  locationId: string
  workFormatId: string
  skillIds: string[]
  referralBonus: string
  interviewNotes: string
  vacancyUrl: string
  status: OpportunityStatus
}

export const emptyOpportunityFormValues = (): OpportunityFormValues => ({
  title: '',
  companyId: '',
  roleId: '',
  gradeId: '',
  locationId: '',
  workFormatId: '',
  skillIds: [],
  referralBonus: '',
  interviewNotes: '',
  vacancyUrl: '',
  status: 'published',
})

export const opportunityCardToFormValues = (card: OpportunityCard): OpportunityFormValues => ({
  title: card.title,
  companyId: resolveRelationId(card.company) ?? '',
  roleId: resolveRelationId(card.role) ?? '',
  gradeId: resolveRelationId(card.grade) ?? '',
  locationId: resolveRelationId(card.location) ?? '',
  workFormatId: resolveRelationId(card.work_format) ?? '',
  skillIds: resolveSkillIds(card.skills),
  referralBonus: card.referral_bonus ?? '',
  interviewNotes: card.interview_notes ?? '',
  vacancyUrl: card.vacancy_url ?? '',
  status: card.status,
})

export const opportunityFormValuesToMutationBody = (values: OpportunityFormValues) => ({
  title: values.title,
  companyId: values.companyId,
  roleId: values.roleId || null,
  gradeId: values.gradeId || null,
  locationId: values.locationId || null,
  workFormatId: values.workFormatId || null,
  skillIds: values.skillIds,
  referralBonus: values.referralBonus,
  interviewNotes: values.interviewNotes,
  vacancyUrl: values.vacancyUrl,
  status: values.status,
})
