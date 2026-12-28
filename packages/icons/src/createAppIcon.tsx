import type { LucideIcon } from 'lucide-react'
import type { ReactElement, SVGProps } from 'react'
import { ICON_SIZE_CLASS, type IconSize } from './iconSizeClass'

const DEFAULT_STROKE_WIDTH = 2

type AppIconSvgProps = Omit<SVGProps<SVGSVGElement>, 'name' | 'size' | 'children' | 'strokeWidth'>

export type AppIconComponentProps<T extends string> = AppIconSvgProps & {
  name: T
  /** A scale token, or a pixel size for icons that never sat on the scale. */
  size?: IconSize | number
  strokeWidth?: number
}

export type AppIconComponent<T extends string> = (props: AppIconComponentProps<T>) => ReactElement

export function createAppIcon<T extends string>(
  registry: Record<T, LucideIcon>,
): AppIconComponent<T> {
  return function AppIcon({
    name,
    size = 'sm',
    strokeWidth = DEFAULT_STROKE_WIDTH,
    className = '',
    'aria-label': ariaLabel,
    'aria-hidden': ariaHidden,
    ...rest
  }) {
    const Icon = registry[name]
    const Lucide = Icon as LucideIcon
    const sizeClass = typeof size === 'number' ? '' : ICON_SIZE_CLASS[size]
    return (
      <Lucide
        {...rest}
        size={typeof size === 'number' ? size : undefined}
        className={`shrink-0 ${sizeClass} ${className}`.trim()}
        strokeWidth={strokeWidth}
        aria-label={ariaLabel}
        aria-hidden={ariaHidden ?? (ariaLabel ? undefined : true)}
      />
    )
  }
}
