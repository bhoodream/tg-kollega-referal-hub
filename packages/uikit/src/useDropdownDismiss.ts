import { useEffect, type RefObject } from 'react'

type UseDropdownDismissOptions = {
  isOpen: boolean
  onClose: () => void
  rootRef: RefObject<HTMLElement | null>
  triggerRef: RefObject<HTMLElement | null>
  panelRef: RefObject<HTMLElement | null>
}

export const useDropdownDismiss = ({
  isOpen,
  onClose,
  rootRef,
  triggerRef,
  panelRef,
}: UseDropdownDismissOptions): void => {
  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return
      }
      // Consume Escape so parent Radix dialogs do not dismiss on the same keypress.
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      onClose()
      triggerRef.current?.focus()
    }

    // Capture + prefer running ahead of later-registered dialog handlers when possible.
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen, onClose, triggerRef])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        rootRef.current?.contains(target) ||
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return
      }
      onClose()
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [isOpen, onClose, panelRef, rootRef, triggerRef])
}
