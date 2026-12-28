export const ANCHORED_POPOVER_SELECTOR = '[data-anchored-popover]'

export function isAnchoredPopoverOpen(
  ownerId?: string,
  doc: Document = document,
): boolean {
  const popovers = doc.querySelectorAll<HTMLElement>(ANCHORED_POPOVER_SELECTOR)
  return ownerId === undefined
    ? popovers.length > 0
    : [...popovers].some((popover) => popover.dataset.anchoredPopoverOwner === ownerId)
}
