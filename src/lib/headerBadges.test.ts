import { describe, expect, it } from 'vitest'
import {
  createHubStatusBadge,
  resolveHeaderBadgeChromePresentations,
  resolveHeaderBadgeShortLabel,
  resolveHeaderBadges,
  resolveStatusBadgeIcon,
  STATUS_BADGE_TONE_ICON,
} from './headerBadges'

describe('status badge icons', () => {
  it('maps each tone to an icon', () => {
    expect(STATUS_BADGE_TONE_ICON).toEqual({
      accent: 'Sparkles',
      success: 'CheckCircle2',
      warning: 'AlertCircle',
      danger: 'Ban',
      muted: 'FileText',
      beta: 'Beta',
      support: 'Coins',
      stars: 'Star',
    })
    expect(resolveStatusBadgeIcon('warning')).toBe('AlertCircle')
    expect(resolveStatusBadgeIcon('beta')).toBe('Beta')
    expect(resolveStatusBadgeIcon('support')).toBe('Coins')
    expect(resolveStatusBadgeIcon('stars')).toBe('Star')
  })

  it('creates badge with icon derived from tone', () => {
    expect(createHubStatusBadge('бета', 'beta')).toEqual({
      label: 'бета',
      tone: 'beta',
      icon: 'Beta',
    })
  })
})

describe('resolveHeaderBadges', () => {
  it('returns custom badge only', () => {
    expect(
      resolveHeaderBadges({
        statusBadge: { label: 'бета', tone: 'accent', icon: 'Sparkles' },
        appMode: 'normal',
        readonly: false,
      }),
    ).toEqual([{ label: 'бета', tone: 'accent', icon: 'Sparkles', source: 'custom' }])
  })

  it('ignores legacy readonly flags', () => {
    expect(
      resolveHeaderBadges({
        appMode: 'normal',
        readonly: true,
      }),
    ).toEqual([])
  })
})

describe('resolveHeaderBadgeShortLabel', () => {
  it('keeps labels unchanged', () => {
    expect(resolveHeaderBadgeShortLabel('альфа', 'custom')).toBe('альфа')
  })
})

describe('resolveHeaderBadgeChromePresentations', () => {
  it('uses pill variant for custom badge', () => {
    expect(
      resolveHeaderBadgeChromePresentations({
        statusBadge: { label: 'альфа', tone: 'warning', icon: 'AlertCircle' },
        appMode: 'normal',
        readonly: false,
      }),
    ).toEqual([
      {
        label: 'альфа',
        tone: 'warning',
        icon: 'AlertCircle',
        source: 'custom',
        variant: 'pill',
        displayLabel: 'альфа',
      },
    ])
  })
})
