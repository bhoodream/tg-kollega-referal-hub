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
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      const root = rootRef.current

      if (!root?.contains(target)) {
        onClose()
        return
      }

      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return
      }

      onClose()
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [isOpen, onClose, panelRef, rootRef, triggerRef])
}
