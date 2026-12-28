import { createContext } from 'react'

/**
 * Lets `AppDialogDescription` tell its `AppDialogContent` that a description exists,
 * so the content links `aria-describedby` only when there is something to point at.
 */
export type DialogDescriptionPresence = {
  register: () => () => void
}

export const DialogDescriptionPresenceContext = createContext<DialogDescriptionPresence | null>(null)
