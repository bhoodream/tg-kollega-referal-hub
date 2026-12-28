import { describe, expect, it } from 'vitest'
import { ApiClientError } from './apiClient'
import { localizePolicyMessage, mapApiErrorMessage } from './apiErrorMessages'

describe('mapApiErrorMessage', () => {
  it('localizes role change cooldown error', () => {
    const error = new ApiClientError('Role can only be changed once per day', 400)
    expect(mapApiErrorMessage(error, 'fallback')).toBe(
      'Роль можно менять не чаще одного раза в сутки',
    )
  })

  it('localizes opportunity daily quota error', () => {
    const error = new ApiClientError('You can create at most 3 opportunities per day', 400)
    expect(mapApiErrorMessage(error, 'fallback')).toBe(
      'Можно опубликовать не более 3 рефов в сутки',
    )
  })

  it('localizes referral request quota error', () => {
    const error = new ApiClientError('You can send at most 5 referral requests per day', 400)
    expect(mapApiErrorMessage(error, 'fallback')).toBe('Можно отправить не более 5 заявок в сутки')
  })

  it('localizes max length validation error', () => {
    const error = new ApiClientError('Title must be at most 120 characters', 400)
    expect(mapApiErrorMessage(error, 'fallback')).toBe('Title — не более 120 символов')
  })

  it('localizes rate limit error', () => {
    const error = new ApiClientError('Too many requests', 429)
    expect(mapApiErrorMessage(error, 'fallback')).toBe(
      'Слишком много запросов. Подождите минуту и попробуйте снова',
    )
  })

  it('localizes opportunity delete guard error', () => {
    const error = new ApiClientError('Cannot delete opportunity with referral requests', 400)
    expect(mapApiErrorMessage(error, 'fallback')).toBe(
      'Нельзя удалить реф, на который уже есть заявки',
    )
  })

  it('localizes referral profile prerequisite error', () => {
    const error = new ApiClientError('Create a profile before requesting a referral', 400)
    expect(mapApiErrorMessage(error, 'fallback')).toBe(
      'Сначала заполните профиль во вкладке «Профиль»',
    )
  })

  it('localizes forbidden Directus permission errors', () => {
    const error = new ApiClientError('Forbidden', 403)
    expect(mapApiErrorMessage(error, 'fallback')).toBe(
      'Недостаточно прав для выполнения операции. Обратитесь к администратору.',
    )
  })

  it('returns fallback for unknown errors', () => {
    expect(mapApiErrorMessage(new Error('unknown'), 'fallback')).toBe('unknown')
    expect(mapApiErrorMessage({}, 'fallback')).toBe('fallback')
  })

  it('does not localize removed CV upload policy messages', () => {
    const uploadEraMessages = [
      'You can upload at most 3 CV files per day',
      'Create profile before uploading CV',
      'CV must be a PDF file',
      'CV file must be 5MB or less',
      'Failed to upload CV',
      'Failed to load profile after CV upload',
      'file is required',
    ]

    for (const message of uploadEraMessages) {
      expect(localizePolicyMessage(message)).toBeNull()
      expect(mapApiErrorMessage(new ApiClientError(message, 400), 'fallback')).toBe(message)
    }
  })
})
