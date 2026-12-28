import { isSupportAmountAllowed } from './supportConfig'

export type SupportAmountValidation = { ok: true; amount: number } | { ok: false; error: string }

const validateSupportAmount = (amount: unknown, presets: number[]): SupportAmountValidation => {
  if (typeof amount !== 'number' || !Number.isInteger(amount)) {
    return { ok: false, error: 'Unsupported donation amount' }
  }
  if (!isSupportAmountAllowed(amount, presets)) {
    return { ok: false, error: 'Unsupported donation amount' }
  }
  return { ok: true, amount }
}

export const validateSupportStarsAmount = (
  amount: unknown,
  presets: number[],
): SupportAmountValidation => validateSupportAmount(amount, presets)
