import { describe, expect, it } from 'vitest'
import {
  formatCommunityStarsCollectedLine,
  formatMonthlyGoalLine,
  formatMonthlyGoalPercent,
  isMonthlyGoalOverfulfilled,
  resolveMonthlyGoalBarWidth,
  resolveMonthlyGoalProgress,
  resolveSupportMonthlyGoalStars,
} from './supportMonthlyGoal'

describe('supportMonthlyGoal', () => {
  it('resolves an unset, blank, non-positive, or garbage goal to 0', () => {
    expect(resolveSupportMonthlyGoalStars(undefined)).toBe(0)
    expect(resolveSupportMonthlyGoalStars('')).toBe(0)
    expect(resolveSupportMonthlyGoalStars('   ')).toBe(0)
    expect(resolveSupportMonthlyGoalStars('0')).toBe(0)
    expect(resolveSupportMonthlyGoalStars('-5')).toBe(0)
    expect(resolveSupportMonthlyGoalStars('abc')).toBe(0)
    expect(resolveSupportMonthlyGoalStars('1e3')).toBe(0)
    expect(resolveSupportMonthlyGoalStars('250abc')).toBe(0)
  })

  it('parses a positive stars goal', () => {
    expect(resolveSupportMonthlyGoalStars('250')).toBe(250)
  })

  it('calculates stars progress against the goal', () => {
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: 120,
        goalStars: 250,
        periodLabel: 'Июль 2026',
      }),
    ).toEqual({
      goalStars: 250,
      starsCollected: 120,
      starsPercent: 48,
      periodLabel: 'Июль 2026',
    })
  })

  it('returns null when the goal is not set', () => {
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: 120,
        goalStars: 0,
        periodLabel: 'Июль 2026',
      }),
    ).toBeNull()
  })

  it('returns null when the goal is not finite', () => {
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: 120,
        goalStars: Number.NaN,
        periodLabel: 'Июль 2026',
      }),
    ).toBeNull()
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: 120,
        goalStars: Number.POSITIVE_INFINITY,
        periodLabel: 'Июль 2026',
      }),
    ).toBeNull()
  })

  it('treats a non-finite stars total as zero collected', () => {
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: Number.NaN,
        goalStars: 250,
        periodLabel: 'Июль 2026',
      }),
    ).toEqual({
      goalStars: 250,
      starsCollected: 0,
      starsPercent: 0,
      periodLabel: 'Июль 2026',
    })
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: Number.POSITIVE_INFINITY,
        goalStars: 250,
        periodLabel: 'Июль 2026',
      }),
    ).toEqual({
      goalStars: 250,
      starsCollected: 0,
      starsPercent: 0,
      periodLabel: 'Июль 2026',
    })
  })

  it('allows percent above 100 when the goal is exceeded', () => {
    expect(
      resolveMonthlyGoalProgress({
        starsTotal: 300,
        goalStars: 250,
        periodLabel: 'Июль 2026',
      })?.starsPercent,
    ).toBe(120)
  })

  it('detects overfulfilled goals and caps the bar at 100', () => {
    const progress = resolveMonthlyGoalProgress({
      starsTotal: 300,
      goalStars: 250,
      periodLabel: 'Июль 2026',
    })
    if (!progress) {
      throw new Error('expected monthly goal progress')
    }
    expect(isMonthlyGoalOverfulfilled(progress)).toBe(true)
    expect(resolveMonthlyGoalBarWidth(progress.starsPercent)).toBe(100)
    expect(formatMonthlyGoalPercent(progress)).toBe('120%')
  })

  it('formats the goal line and the collected-only line', () => {
    const progress = resolveMonthlyGoalProgress({
      starsTotal: 120,
      goalStars: 250,
      periodLabel: 'Июль 2026',
    })
    if (!progress) {
      throw new Error('expected monthly goal progress')
    }
    expect(formatMonthlyGoalLine(progress)).toBe('Собрано за Июль 2026: 120 ★ из 250 ★')
    expect(formatCommunityStarsCollectedLine('Июль 2026', 120)).toBe('Собрано за Июль 2026: 120 ★')
  })
})
