export const scrollToElement = (
  element: HTMLElement | null | undefined,
  options?: ScrollIntoViewOptions,
): void => {
  if (!element) {
    return
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        ...options,
      })
    })
  })
}
