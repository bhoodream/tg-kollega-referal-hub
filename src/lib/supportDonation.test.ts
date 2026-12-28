import { describe, expect, it } from 'vitest'
import { validateSupportStarsAmount } from './supportDonation'

describe('supportDonation validation', () => {
  it('validates stars amount against presets', () => {
    expect(validateSupportStarsAmount(50, [50, 100, 250])).toEqual({ ok: true, amount: 50 })
    expect(validateSupportStarsAmount(1.5, [50, 100, 250])).toEqual({
      ok: false,
      error: 'Unsupported donation amount',
    })
  })

  it('rejects non-numeric, out-of-preset, zero, and negative stars amounts', () => {
    const presets = [50, 100, 250]
    const rejected = { ok: false, error: 'Unsupported donation amount' }
    expect(validateSupportStarsAmount('50', presets)).toEqual(rejected)
    expect(validateSupportStarsAmount(75, presets)).toEqual(rejected)
    expect(validateSupportStarsAmount(0, presets)).toEqual(rejected)
    expect(validateSupportStarsAmount(-50, presets)).toEqual(rejected)
    expect(validateSupportStarsAmount(undefined, presets)).toEqual(rejected)
  })
})
