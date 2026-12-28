import type { AppIconComponent, AppIconComponentProps } from './createAppIcon'
import type { IconSize } from './iconSizeClass'

type IconButtonProps<T extends string> = {
  icon: T
  children: React.ReactNode
  className?: string
  disabled?: boolean
  type?: 'button' | 'submit'
  onClick?: () => void
  title?: string
  iconSize?: IconSize
  iconPosition?: 'start' | 'end'
}

export function createIconButton<T extends string>(AppIcon: AppIconComponent<T>) {
  return function IconButton({
    icon,
    children,
    className = '',
    disabled,
    type = 'button',
    onClick,
    title,
    iconSize = 'xs',
    iconPosition = 'start',
  }: IconButtonProps<T>) {
    const iconProps: AppIconComponentProps<T> = { name: icon, size: iconSize, 'aria-hidden': true }

    return (
      <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={`inline-flex items-center justify-center gap-1.5 ${className}`.trim()}
      >
        {iconPosition === 'end' ? (
          <>
            <span>{children}</span>
            <AppIcon {...iconProps} />
          </>
        ) : (
          <>
            <AppIcon {...iconProps} />
            <span>{children}</span>
          </>
        )}
      </button>
    )
  }
}
