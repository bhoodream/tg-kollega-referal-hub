import type { AppIconName } from './appIconName'
import type { DictionaryType, ReferralRequestStatus } from './types'

export const DICTIONARY_COLLECTION: Record<DictionaryType, keyof import('./types').TrSchema> = {
  companies: 'tr_companies',
  skills: 'tr_skills',
  grades: 'tr_grades',
  roles: 'tr_roles',
  locations: 'tr_locations',
  workFormats: 'tr_work_formats',
}

export const CREATABLE_DICTIONARIES = new Set<DictionaryType>(['companies', 'skills'])

export const HOME_PATH = '/'
export const OPPORTUNITIES_PATH = '/opportunities'
export const PROFILE_PATH = '/profile'
export const REQUESTS_PATH = '/requests'
export const FEEDBACK_PATH = '/feedback'
export const MEMBERS_PATH = '/members'

export type AppTab = 'home' | 'opportunities' | 'requests' | 'members'

export const APP_TABS: { id: AppTab; label: string; path: string; icon: AppIconName }[] = [
  { id: 'home', label: 'Главная', path: HOME_PATH, icon: 'Home' },
  { id: 'opportunities', label: 'Рефы', path: OPPORTUNITIES_PATH, icon: 'Briefcase' },
  { id: 'requests', label: 'Заявки', path: REQUESTS_PATH, icon: 'Inbox' },
  { id: 'members', label: 'Участники', path: MEMBERS_PATH, icon: 'Users' },
]

export const FEEDBACK_ELIGIBLE_STATUSES = new Set(['referred', 'completed'])

export const INACTIVE_REFERRAL_REQUEST_STATUSES: readonly ReferralRequestStatus[] = [
  'rejected',
  'completed',
  'withdrawn',
]

export const canSendReferralRequest = (
  status: ReferralRequestStatus | null | undefined,
): boolean => !status || status === 'withdrawn'

export const INIT_DATA_HEADER = 'x-telegram-init-data'
export const INIT_DATA_QUERY_PARAM = 'telegram_init_data'
