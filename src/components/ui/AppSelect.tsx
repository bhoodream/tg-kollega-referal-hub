import React, { forwardRef, useContext } from 'react'
import { HubConfigContext } from '../../context/HubConfigContext'
import { APP_FIELD_ROOT_ATTR, APP_SELECT_CLASS, fieldInvalidClass } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'
import { AppFieldError, resolveFieldErrorId } from './AppFieldError'

type AppSelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
}

export const AppSelect = forwardRef<HTMLSelectElement, AppSelectProps>(function AppSelect(
  { label, error, className = '', id, disabled, children, ...props },
  ref,
) {
  const hubConfig = useContext(HubConfigContext)
  const isReadonly = hubConfig?.readonly ?? false
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  const errorId = resolveFieldErrorId(selectId)
  const hasError = Boolean(error)

  return (
    <div className="block text-sm" {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
      <label className="block" htmlFor={selectId}>
        {label ? <span className="mb-1 block text-ink-muted">{label}</span> : null}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={`${APP_SELECT_CLASS} ${fieldInvalidClass(hasError)} ${className}`.trim()}
            disabled={disabled || isReadonly}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? errorId : undefined}
            {...props}
          >
            {children}
          </select>
          <AppIcon
            name="ChevronDown"
            size="sm"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
        </div>
      </label>
      <AppFieldError id={errorId} error={error} />
    </div>
  )
})
