import type { CSSProperties } from 'react'
import { AppToaster as SharedToaster, toast } from '@revolyutsiya/uikit/AppToaster'

const TOAST_TOKEN_STYLE = {
  '--normal-bg': 'var(--color-toast-bg)',
  '--normal-border': 'var(--color-toast-border)',
  '--normal-text': 'var(--color-toast-text)',
  '--success-bg': 'var(--color-toast-success-bg)',
  '--success-border': 'var(--color-toast-success-border)',
  '--success-text': 'var(--color-toast-success-text)',
  '--error-bg': 'var(--color-toast-error-bg)',
  '--error-border': 'var(--color-toast-error-border)',
  '--error-text': 'var(--color-toast-error-text)',
} as CSSProperties

const TOAST_OPTIONS = {
  classNames: {
    toast: 'backdrop-blur-md shadow-lg !w-[min(calc(100vw-2rem),22rem)]',
    title: 'font-medium leading-snug',
    description: 'text-xs opacity-90 mt-0.5',
  },
}

const TOAST_OFFSET = { top: 'max(3.5rem, calc(env(safe-area-inset-top) + 0.75rem))' }

export function AppToaster() {
  return (
    <SharedToaster
      position="top-center"
      duration={4000}
      visibleToasts={4}
      offset={TOAST_OFFSET}
      style={TOAST_TOKEN_STYLE}
      toastOptions={TOAST_OPTIONS}
    />
  )
}

export { toast }
