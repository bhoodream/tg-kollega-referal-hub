import { describe, expect, it } from 'vitest'
import { HUB_STAT_CATEGORY_LABELS, isHubStatCategory } from './hubStatCategory'

describe('hubStatCategory', () => {
  it('labels all categories', () => {
    expect(HUB_STAT_CATEGORY_LABELS.companies).toBe('Компании')
    expect(HUB_STAT_CATEGORY_LABELS.grades).toBe('Грейды')
  })

  it('validates category ids', () => {
    expect(isHubStatCategory('skills')).toBe(true)
    expect(isHubStatCategory('donations')).toBe(false)
  })
})
