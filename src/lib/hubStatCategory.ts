export type HubStatCategory = 'companies' | 'roles' | 'skills' | 'grades'

export const HUB_STAT_CATEGORY_LABELS: Record<HubStatCategory, string> = {
  companies: 'Компании',
  roles: 'Направления',
  skills: 'Скиллы',
  grades: 'Грейды',
}

export const isHubStatCategory = (value: string): value is HubStatCategory =>
  value === 'companies' ||
  value === 'roles' ||
  value === 'skills' ||
  value === 'grades'
