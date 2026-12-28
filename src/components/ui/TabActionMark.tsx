import React from 'react'

type TabActionMarkProps = {
  label?: string
}

export const TabActionMark: React.FC<TabActionMarkProps> = ({ label = 'Требует действия' }) => (
  <span
    className="pointer-events-none absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger ring-2 ring-surface"
    role="img"
    aria-label={label}
    title={label}
  />
)
