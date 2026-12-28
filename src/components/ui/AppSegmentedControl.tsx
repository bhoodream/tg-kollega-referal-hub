import React from 'react'
import type { AppIconName } from '../../lib/appIconName'
import {
  APP_SEGMENTED_CONTROL_CLASS,
  APP_SEGMENTED_OPTION_ACTIVE_CLASS,
  APP_SEGMENTED_OPTION_CLASS,
} from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'

type AppSegmentedOption<T extends string> = {
  value: T
  label: string
  icon?: AppIconName
}

type AppSegmentedControlProps<T extends string> = {
  value: T
  options: AppSegmentedOption<T>[]
  onChange: (value: T) => void
  className?: string
  ariaLabel?: string
}

export const AppSegmentedControl = <T extends string>({
  value,
  options,
  onChange,
  className = '',
  ariaLabel = 'Режим',
}: AppSegmentedControlProps<T>) => (
  <div className={`${APP_SEGMENTED_CONTROL_CLASS} ${className}`.trim()} role="tablist" aria-label={ariaLabel}>
    {options.map((option) => {
      const isActive = option.value === value
      return (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={isActive}
          className={`${APP_SEGMENTED_OPTION_CLASS} ${isActive ? APP_SEGMENTED_OPTION_ACTIVE_CLASS : ''}`.trim()}
          onClick={() => onChange(option.value)}
        >
          {option.icon ? <AppIcon name={option.icon} size="xs" className="shrink-0" /> : null}
          {option.label}
        </button>
      )
    })}
  </div>
)
