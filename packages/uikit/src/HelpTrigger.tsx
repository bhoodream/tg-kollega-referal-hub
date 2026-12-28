import React from 'react'

type HelpTriggerProps = {
  label?: string
  disabled?: boolean
  className?: string
  onClick: () => void
}

export function HelpTrigger({
  label = 'Подробнее',
  disabled = false,
  className = '',
  onClick,
}: HelpTriggerProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex size-9 items-center justify-center rounded-full border border-border text-ink-muted ${className}`.trim()}
      aria-label={label}
      title={label}
    >
      ?
    </button>
  )
}
