import { useEffect, useState, type CSSProperties } from 'react'
import { Toaster, toast, type ToasterProps } from 'sonner'
import { MODAL_Z_TOAST } from './modalLayer'

export type ToastPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right'

export type ToastTheme = 'light' | 'dark'

export type AppToasterProps = {
  position?: ToastPosition
  duration?: number
  visibleToasts?: number
  offset?: ToasterProps['offset']
  toastOptions?: ToasterProps['toastOptions']
  /** Extra CSS variables layered over the shared toast colours. */
  style?: CSSProperties
  /** Maps the document `data-theme` value to Sonner's light/dark; defaults to a name-suffix heuristic. */
  resolveTheme?: (themeAttr: string) => ToastTheme
}

const surfaceVars = {
  '--normal-bg': 'var(--color-surface)',
  '--normal-border': 'var(--color-border)',
  '--normal-text': 'var(--color-ink)',
  '--success-bg': 'var(--color-surface)',
  '--success-border': 'color-mix(in oklch, var(--color-accent) 40%, transparent)',
  '--success-text': 'var(--color-accent)',
  '--error-bg': 'var(--color-surface)',
  '--error-border': 'color-mix(in oklch, var(--color-danger) 40%, transparent)',
  '--error-text': 'var(--color-danger)',
  '--info-bg': 'var(--color-surface)',
  '--info-border': 'var(--color-border)',
  '--info-text': 'var(--color-ink)',
  '--warning-bg': 'var(--color-surface)',
  '--warning-border': 'var(--color-border)',
  '--warning-text': 'var(--color-ink)',
} as CSSProperties

export function resolveThemeBySuffix(themeAttr: string): ToastTheme {
  return themeAttr.endsWith('dark') || themeAttr.endsWith('black') ? 'dark' : 'light'
}

function readDocumentTheme(resolveTheme: (themeAttr: string) => ToastTheme): ToastTheme {
  if (typeof document === 'undefined') return 'light'
  return resolveTheme(document.documentElement.dataset.theme ?? '')
}

export function AppToaster({
  position = 'top-right',
  duration,
  visibleToasts,
  offset,
  toastOptions,
  style,
  resolveTheme = resolveThemeBySuffix,
}: AppToasterProps) {
  const [theme, setTheme] = useState<ToastTheme>('light')

  useEffect(() => {
    setTheme(readDocumentTheme(resolveTheme))
    const observer = new MutationObserver(() => setTheme(readDocumentTheme(resolveTheme)))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [resolveTheme])

  return (
    <Toaster
      theme={theme}
      richColors
      position={position}
      closeButton
      duration={duration}
      visibleToasts={visibleToasts}
      offset={offset}
      toastOptions={toastOptions}
      style={{ zIndex: MODAL_Z_TOAST, pointerEvents: 'auto', ...surfaceVars, ...style }}
    />
  )
}

export { toast }
