import type { SearchStatus, TrProfile } from './types'
import { resolveRelationId } from './relationId'
import { resolveSkillIds } from './utils'

export type ProfileFormValues = {
  headline: string
  companyId: string
  roleId: string
  gradeId: string
  locationId: string
  workFormatId: string
  skillIds: string[]
  experienceYears: string
  cvUrl: string
  profileUrl: string
  searchStatus: SearchStatus
  isAnonymous: boolean
}

export const emptyProfileFormValues = (): ProfileFormValues => ({
  headline: '',
  companyId: '',
  roleId: '',
  gradeId: '',
  locationId: '',
  workFormatId: '',
  skillIds: [],
  experienceYears: '',
  cvUrl: '',
  profileUrl: '',
  searchStatus: 'hired',
  isAnonymous: false,
})

export const profileToFormValues = (profile: TrProfile): ProfileFormValues => ({
  headline: profile.headline,
  companyId: resolveRelationId(profile.company) ?? '',
  roleId: resolveRelationId(profile.role) ?? '',
  gradeId: resolveRelationId(profile.grade) ?? '',
  locationId: resolveRelationId(profile.location) ?? '',
  workFormatId: resolveRelationId(profile.work_format) ?? '',
  skillIds: resolveSkillIds(profile.skills),
  experienceYears: profile.experience_years?.toString() ?? '',
  cvUrl: profile.cv_url ?? '',
  profileUrl: profile.profile_url ?? '',
  searchStatus: profile.search_status ?? 'hired',
  isAnonymous: Boolean(profile.is_anonymous),
})

export const profileFormValuesToMutationBody = (values: ProfileFormValues) => ({
  headline: values.headline,
  companyId: values.companyId || null,
  roleId: values.roleId || null,
  gradeId: values.gradeId || null,
  locationId: values.locationId || null,
  workFormatId: values.workFormatId || null,
  skillIds: values.skillIds,
  experienceYears: values.experienceYears ? Number(values.experienceYears) : null,
  cvUrl: values.cvUrl || null,
  profileUrl: values.profileUrl || null,
  searchStatus: values.searchStatus,
  isAnonymous: values.isAnonymous,
})
