import { describe, expect, it } from 'vitest'
import { formatRussianCount } from './formatRussianCount'

describe('formatRussianCount', () => {
  it.each([
    [0, 'дней'],
    [1, 'день'],
    [2, 'дня'],
    [11, 'дней'],
    [21, 'день'],
  ])('uses the Russian plural form for %i', (count, expected) => {
    expect(
      formatRussianCount(count, {
        one: 'день',
        few: 'дня',
        many: 'дней',
      }),
    ).toBe(expected)
  })
})
