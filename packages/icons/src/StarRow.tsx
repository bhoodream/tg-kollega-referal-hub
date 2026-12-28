import { Star } from 'lucide-react'
import { ICON_SIZE_CLASS, type IconSize } from './iconSizeClass'

interface StarRowProps {
  stars: number
  size?: IconSize
  className?: string
  variant?: 'text' | 'icon'
}

const TEXT_SIZE_CLASS: Record<IconSize, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
  '2xl': 'text-4xl',
}

export function StarRow({ stars, size = 'xs', className = '', variant = 'text' }: StarRowProps) {
  if (stars <= 0) return null

  if (variant === 'text') {
    return (
      <span
        className={`inline-block leading-none tracking-tighter ${TEXT_SIZE_CLASS[size]} ${className}`.trim()}
        aria-hidden="true"
      >
        {'★'.repeat(stars)}
      </span>
    )
  }

  return (
    <span className={`inline-flex items-center gap-px ${className}`.trim()} aria-hidden="true">
      {Array.from({ length: stars }, (_, index) => (
        <Star
          key={index}
          className={`shrink-0 ${ICON_SIZE_CLASS[size]}`}
          strokeWidth={1.5}
          fill="currentColor"
        />
      ))}
    </span>
  )
}
