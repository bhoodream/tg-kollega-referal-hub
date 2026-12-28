import React, { useRef } from 'react'
import {
  AppDialog,
  AppDialogContent,
  AppDialogDescription,
  AppDialogFooter,
  AppDialogHeader,
  AppDialogTitle,
} from './AppDialog'
import { BusySpinner } from './BusySpinner'

function withWidthClass(className: string, widthClass: string): string {
  return widthClass ? `${className} ${widthClass}` : className
}

export type ConfirmDialogProps = {
  open: boolean
  title: string
  message?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  confirmIcon?: React.ReactNode
  cancelIcon?: React.ReactNode
  secondaryLabel?: string
  secondaryIcon?: React.ReactNode
  onSecondary?: () => void
  busy?: boolean
  busyLabel?: string
  tone?: 'danger' | 'accent'
  onConfirm: () => void
  onCancel?: () => void
  onOpenChange?: (open: boolean) => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  confirmIcon,
  cancelIcon,
  secondaryLabel,
  secondaryIcon,
  onSecondary,
  busy = false,
  busyLabel = 'Выполняем…',
  tone = 'danger',
  onConfirm,
  onCancel,
  onOpenChange,
}: ConfirmDialogProps) {
  const confirmClass = tone === 'danger' ? 'bg-danger text-white' : 'bg-accent text-white'
  const stackedActions = Boolean(secondaryLabel)
  const stackedWidthClass = stackedActions ? 'w-full sm:w-auto' : ''
  const actionPaddingClass = stackedActions ? 'whitespace-nowrap px-3' : 'px-4'
  const cancelRef = useRef<HTMLButtonElement>(null)
  const close = () => {
    onCancel?.()
    onOpenChange?.(false)
  }
  const actions = (
    <>
      <button
        ref={cancelRef}
        type="button"
        className={withWidthClass(
          `inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-border ${actionPaddingClass} py-2 text-ink`,
          stackedWidthClass,
        )}
        disabled={busy}
        onClick={close}
      >
        {cancelIcon}
        {cancelLabel}
      </button>
      {secondaryLabel ? (
        <button
          type="button"
          className={withWidthClass(
            `inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-danger ${actionPaddingClass} py-2 text-danger`,
            stackedWidthClass,
          )}
          disabled={busy}
          onClick={onSecondary}
        >
          {secondaryIcon}
          {secondaryLabel}
        </button>
      ) : null}
      <button
        type="button"
        className={withWidthClass(
          `inline-flex flex-1 items-center justify-center gap-1.5 rounded-full ${actionPaddingClass} py-2 disabled:opacity-50 ${confirmClass}`,
          stackedWidthClass,
        )}
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={() => {
          onConfirm()
          onOpenChange?.(false)
        }}
      >
        {busy ? (
          <>
            <BusySpinner />
            {busyLabel}
          </>
        ) : (
          <>
            {confirmIcon}
            {confirmLabel}
          </>
        )}
      </button>
    </>
  )

  return (
    <AppDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <AppDialogContent
        size="sm"
        layer="confirm"
        showClose={false}
        dismissible={!busy}
        onOpenAutoFocus={(event) => {
          if (!secondaryLabel) return
          event.preventDefault()
          cancelRef.current?.focus()
        }}
      >
        <AppDialogHeader className="border-b-0 pr-0">
          <AppDialogTitle>{title}</AppDialogTitle>
        </AppDialogHeader>
        <AppDialogDescription>{message}</AppDialogDescription>
        <AppDialogFooter className="border-t-0">
          {stackedActions ? (
            <div className="flex w-full flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
              {actions}
            </div>
          ) : (
            actions
          )}
        </AppDialogFooter>
      </AppDialogContent>
    </AppDialog>
  )
}
