import { APP_FIELD_ROOT_ATTR } from './appUiTokens'

export const focusFirstFormError = (): void => {
  const activeElement = document.activeElement
  if (!(activeElement instanceof HTMLElement)) {
    return
  }

  const scrollTarget =
    activeElement.closest<HTMLElement>(`[${APP_FIELD_ROOT_ATTR}]`) ?? activeElement

  scrollTarget.scrollIntoView({
    behavior: 'auto',
    block: 'center',
    inline: 'nearest',
  })

  activeElement.focus({ preventScroll: true })
}
