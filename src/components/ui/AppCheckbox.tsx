import React, { forwardRef, useContext } from 'react'
import { HubConfigContext } from '../../context/HubConfigContext'
import { APP_CHECKBOX_CLASS, APP_FIELD_ROOT_ATTR, fieldInvalidClass } from '../../lib/appUiTokens'
import { AppFieldError, resolveFieldErrorId } from './AppFieldError'

type AppCheckboxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
  error?: string
}

export const AppCheckbox = forwardRef<HTMLInputElement, AppCheckboxProps>(function AppCheckbox(
  { label, error, className = '', id, disabled, ...props },
  ref,
) {
  const hubConfig = useContext(HubConfigContext)
  const isReadonly = hubConfig?.readonly ?? false
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')
  const errorId = resolveFieldErrorId(inputId)
  const hasError = Boolean(error)

  return (
    <div className="text-sm" {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
      <label className="flex cursor-pointer items-center gap-2.5" htmlFor={inputId}>
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className={`${APP_CHECKBOX_CLASS} ${fieldInvalidClass(hasError)} ${className}`.trim()}
          disabled={disabled || isReadonly}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          {...props}
        />
        <span className="text-ink">{label}</span>
      </label>
      <AppFieldError id={errorId} error={error} />
    </div>
  )
})
