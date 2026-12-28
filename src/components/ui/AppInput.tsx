import React, { forwardRef, useContext } from 'react'
import { HubConfigContext } from '../../context/HubConfigContext'
import { APP_FIELD_ROOT_ATTR, APP_INPUT_CLASS, APP_TEXTAREA_CLASS, fieldInvalidClass } from '../../lib/appUiTokens'
import { AppFieldError, resolveFieldErrorId } from './AppFieldError'

type AppInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
}

export const AppInput = forwardRef<HTMLInputElement, AppInputProps>(function AppInput(
  { label, error, className = '', id, disabled, ...props },
  ref,
) {
  const hubConfig = useContext(HubConfigContext)
  const isReadonly = hubConfig?.readonly ?? false
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  const errorId = resolveFieldErrorId(inputId)
  const hasError = Boolean(error)

  return (
    <div className="block text-sm" {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
      <label className="block" htmlFor={inputId}>
        {label ? <span className="mb-1 block text-ink-muted">{label}</span> : null}
        <input
          ref={ref}
          id={inputId}
          className={`${APP_INPUT_CLASS} ${fieldInvalidClass(hasError)} ${className}`.trim()}
          disabled={disabled || isReadonly}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          {...props}
        />
      </label>
      <AppFieldError id={errorId} error={error} />
    </div>
  )
})

type AppTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
}

export const AppTextarea = forwardRef<HTMLTextAreaElement, AppTextareaProps>(function AppTextarea(
  { label, error, className = '', id, disabled, ...props },
  ref,
) {
  const hubConfig = useContext(HubConfigContext)
  const isReadonly = hubConfig?.readonly ?? false
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  const errorId = resolveFieldErrorId(inputId)
  const hasError = Boolean(error)

  return (
    <div className="block text-sm" {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
      <label className="block" htmlFor={inputId}>
        {label ? <span className="mb-1 block text-ink-muted">{label}</span> : null}
        <textarea
          ref={ref}
          id={inputId}
          className={`${APP_TEXTAREA_CLASS} ${fieldInvalidClass(hasError)} ${className}`.trim()}
          disabled={disabled || isReadonly}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          {...props}
        />
      </label>
      <AppFieldError id={errorId} error={error} />
    </div>
  )
})
