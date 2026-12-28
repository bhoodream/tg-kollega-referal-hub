import type { ReactNode } from 'react'

type ThemeToggleButtonProps = {
  ready: boolean
  isDark: boolean
  onToggle: () => void
  className?: string
  label: string
  title?: string
  children?: ReactNode
}

export function ThemeToggleButton({
  ready,
  isDark,
  onToggle,
  className = '',
  label,
  title,
  children,
}: ThemeToggleButtonProps) {
  if (!ready) {
    return <button type="button" aria-busy="true" aria-label="Тема оформления" className={className} />
  }

  return (
    <button type="button" aria-pressed={isDark} aria-label={label} title={title} onClick={onToggle} className={className}>
      {children}
    </button>
  )
}
