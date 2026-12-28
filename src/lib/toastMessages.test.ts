import { describe, expect, it } from 'vitest'
import { APP_TOAST_MESSAGES, getDictionaryCreateToastMessages } from './toastMessages'

describe('getDictionaryCreateToastMessages', () => {
  it('returns company messages', () => {
    expect(getDictionaryCreateToastMessages('companies')).toEqual({
      success: APP_TOAST_MESSAGES.dictionaryCompanyCreated,
      failed: APP_TOAST_MESSAGES.dictionaryCompanyCreateFailed,
    })
  })

  it('returns skill messages', () => {
    expect(getDictionaryCreateToastMessages('skills')).toEqual({
      success: APP_TOAST_MESSAGES.dictionarySkillCreated,
      failed: APP_TOAST_MESSAGES.dictionarySkillCreateFailed,
    })
  })
})
