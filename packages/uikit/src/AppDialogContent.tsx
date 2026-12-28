import * as DialogPrimitive from '@radix-ui/react-dialog'
import React, { useId, useMemo, useState } from 'react'
import { DialogDescriptionPresenceContext, type DialogDescriptionPresence } from './dialogDescriptionPresence'
import { isAnchoredPopoverOpen } from './isAnchoredPopoverOpen'
import { modalContentZClass, modalOverlayZClass, type ModalLayer } from './modalLayer'

export type AppDialogSize = 'sm' | 'md' | 'lg' | 'profile' | 'fullscreen' | 'full' | 'viewport'

function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

function appDialogContentSizeClass(size: AppDialogSize): string {
  switch (size) {
    case 'sm':
      return 'w-[min(calc(100%-2rem),28rem)]'
    case 'profile':
      return 'max-w-md w-full'
    case 'lg':
      return 'w-[min(calc(100%-2rem),42rem)]'
    case 'full':
      return 'w-[min(calc(100%-1rem),48rem)]'
    case 'viewport':
    case 'fullscreen':
      return 'fixed inset-0 h-full max-h-none w-full max-w-none rounded-none border-0'
    default:
      return 'max-w-xl w-full'
  }
}

/**
 * Radix links `aria-describedby` to its own Description id unless the prop is present on Content.
 * An explicit `undefined` opts out, which is also how Radix silences its missing-Description warning.
 */
function resolveDescribedByProps(
  explicitId: string | undefined,
  hasDescription: boolean,
): { 'aria-describedby'?: string } {
  if (explicitId != null) return { 'aria-describedby': explicitId }
  return hasDescription ? {} : { 'aria-describedby': undefined }
}

export type AppDialogContentProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
  size?: AppDialogSize
  layer?: ModalLayer
  showClose?: boolean
  closeLabel?: string
  closeClassName?: string
  accessibilityTitle?: string
  accessibilityDescription?: string
  padded?: boolean
  dismissible?: boolean
  fullHeight?: boolean
  overlayClassName?: string
  container?: HTMLElement | null
}

export const AppDialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  AppDialogContentProps
>(function AppDialogContent(
  {
    className = '',
    children,
    size = 'md',
    layer = 'base',
    showClose = true,
    closeLabel = 'Закрыть',
    closeClassName = '',
    accessibilityTitle,
    accessibilityDescription,
    padded = true,
    dismissible = true,
    fullHeight = false,
    overlayClassName = 'bg-overlay backdrop-blur-sm',
    container,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref,
) {
  const dialogId = useId()
  const isFullscreen = size === 'fullscreen'
  const positionClass = isFullscreen
    ? 'fixed inset-0'
    : 'fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
  const shellPaddingClass = padded && !isFullscreen ? 'p-4 sm:p-6' : ''
  const panelClass = isFullscreen
    ? `${appDialogContentSizeClass(size)} flex flex-col bg-bg/95 p-[max(1rem,env(safe-area-inset-top,0px))]`
    : `rounded-3xl border border-border bg-surface text-ink shadow-lg ${shellPaddingClass} flex flex-col ${
        fullHeight
          ? 'h-[calc(100dvh-2rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] max-h-[calc(100dvh-2rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]'
          : 'max-h-[min(90dvh,48rem)]'
      } ${appDialogContentSizeClass(size)}`
  const [hasChildDescription, setHasChildDescription] = useState(false)
  const descriptionPresence = useMemo<DialogDescriptionPresence>(
    () => ({
      register: () => {
        setHasChildDescription(true)
        return () => setHasChildDescription(false)
      },
    }),
    [],
  )
  const hasDescription = accessibilityDescription != null || hasChildDescription
  const describedByProps = resolveDescribedByProps(ariaDescribedBy, hasDescription)

  return (
    <DialogPrimitive.Portal container={container}>
      {isFullscreen ? null : (
        <DialogPrimitive.Overlay className={`fixed inset-0 ${overlayClassName} ${modalOverlayZClass(layer)}`} />
      )}
      <DialogPrimitive.Content
        ref={ref}
        {...describedByProps}
        data-app-dialog-id={dialogId}
        className={`${positionClass} ${panelClass} ${modalContentZClass(layer)} outline-none ${className}`.trim()}
        onPointerDownOutside={(event) => {
          if (!dismissible) event.preventDefault()
        }}
        onEscapeKeyDown={(event) => {
          if (!dismissible || isAnchoredPopoverOpen(dialogId)) event.preventDefault()
        }}
        {...props}
      >
        {accessibilityTitle ? (
          <DialogPrimitive.Title className="sr-only">{accessibilityTitle}</DialogPrimitive.Title>
        ) : null}
        {accessibilityDescription ? (
          <DialogPrimitive.Description className="sr-only">{accessibilityDescription}</DialogPrimitive.Description>
        ) : null}
        <DialogDescriptionPresenceContext.Provider value={descriptionPresence}>
          {children}
        </DialogDescriptionPresenceContext.Provider>
        {showClose && !isFullscreen ? (
          <DialogPrimitive.Close asChild>
            <button
              type="button"
              aria-label={closeLabel}
              title={closeLabel}
              className={`absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-ink ${closeClassName}`.trim()}
            >
              <CloseGlyph />
            </button>
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
})
