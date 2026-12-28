import type { AppIconComponent, AppIconComponentProps } from './createAppIcon'
import type { IconSize } from './iconSizeClass'

type IconLabelProps<T extends string> = {
  icon: T
  iconClassName?: string
  iconSize?: IconSize
  children: React.ReactNode
  className?: string
  as?: 'span' | 'div'
}

export function createIconLabel<T extends string>(AppIcon: AppIconComponent<T>) {
  return function IconLabel({
    icon,
    iconClassName,
    iconSize = 'sm',
    children,
    className = '',
    as: Tag = 'span',
  }: IconLabelProps<T>) {
    const iconProps: AppIconComponentProps<T> = {
      name: icon,
      size: iconSize,
      className: iconClassName,
    }

    return (
      <Tag className={`inline-flex items-center gap-1.5 ${className}`.trim()}>
        <AppIcon {...iconProps} />
        {children}
      </Tag>
    )
  }
}
