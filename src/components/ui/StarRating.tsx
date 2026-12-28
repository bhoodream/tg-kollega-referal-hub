import React, { forwardRef } from 'react'
import { APP_FIELD_INVALID_RATING_CLASS, APP_FIELD_ROOT_ATTR } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'
import { AppFieldError, resolveFieldErrorId } from './AppFieldError'

type StarRatingProps = {
  value: number
  onChange?: (value: number) => void
  readonly?: boolean
  size?: 'sm' | 'md'
  error?: string
  id?: string
}

export const StarRating = forwardRef<HTMLDivElement, StarRatingProps>(function StarRating(
  { value, onChange, readonly = false, size = 'md', error, id },
  ref,
) {
  const iconSize = size === 'sm' ? 'xs' : 'sm'
  const gap = size === 'sm' ? 'gap-0.5' : 'gap-1'
  const fieldId = id ?? 'star-rating'
  const errorId = resolveFieldErrorId(fieldId)
  const hasError = Boolean(error)

  return (
    <div ref={ref} tabIndex={hasError ? -1 : undefined} {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
      <div
        id={fieldId}
        className={`inline-flex items-center ${gap} ${hasError ? APP_FIELD_INVALID_RATING_CLASS : ''}`}
        role="img"
        aria-label={`Рейтинг ${value} из 5`}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
      >
        {Array.from({ length: 5 }, (_, index) => {
          const starValue = index + 1
          const filled = starValue <= value
          const className = filled ? 'text-warning' : 'text-ink-muted/35'

          if (readonly || !onChange) {
            return (
              <span key={starValue} className={className}>
                <AppIcon name="Star" size={iconSize} className={filled ? 'fill-current' : ''} />
              </span>
            )
          }

          return (
            <button
              key={starValue}
              type="button"
              className={`${className} cursor-pointer transition-opacity hover:opacity-80`}
              onClick={() => onChange(starValue)}
              aria-label={`${starValue} из 5`}
            >
              <AppIcon name="Star" size={iconSize} className={filled ? 'fill-current' : ''} />
            </button>
          )
        })}
      </div>
      <AppFieldError id={errorId} error={error} />
    </div>
  )
})
