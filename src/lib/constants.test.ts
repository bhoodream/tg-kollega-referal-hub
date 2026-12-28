import { describe, expect, it } from 'vitest'
import { APP_TABS } from './constants'

describe('constants', () => {
  it('exposes four main tabs without profile', () => {
    expect(APP_TABS).toHaveLength(4)
    expect(APP_TABS.map((tab) => tab.id)).toEqual([
      'home',
      'opportunities',
      'requests',
      'members',
    ])
  })
})
