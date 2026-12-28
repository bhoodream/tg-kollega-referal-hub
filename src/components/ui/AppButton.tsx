import React, { useContext } from 'react'
import type { AppIconName } from '../../lib/appIconName'
import { HubConfigContext } from '../../context/HubConfigContext'
import {
  APP_GHOST_CTA_CLASS,
  APP_PRIMARY_CTA_CLASS,
  APP_SECONDARY_CTA_CLASS,
} from '../../lib/appUiTokens'
import { triggerHaptic } from '../../lib/telegramChrome'
import { AppIcon } from '../icons/AppIcon'

type AppButtonVariant = 'primary' | 'secondary' | 'ghost'

type AppButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: AppButtonVariant
  size?: 'default' | 'icon'
  icon?: AppIconName
  iconPosition?: 'start' | 'end'
  loading?: boolean
}

const variantClass: Record<AppButtonVariant, string> = {
  primary: APP_PRIMARY_CTA_CLASS,
  secondary: APP_SECONDARY_CTA_CLASS,
  ghost: APP_GHOST_CTA_CLASS,
}

export const AppButton: React.FC<AppButtonProps> = ({
  variant = 'primary',
  size = 'default',
  icon,
  iconPosition = 'start',
  loading = false,
  className = '',
  disabled,
  onClick,
  children,
  ...props
}) => {
  const hubConfig = useContext(HubConfigContext)
  const isReadonly = hubConfig?.readonly ?? false
  const activeIcon = loading ? 'Loader2' : icon
  const iconNode = activeIcon ? (
    <AppIcon name={activeIcon} size="xs" className={loading ? 'animate-spin' : undefined} />
  ) : null

  return (
    <button
      type="button"
      className={`${variantClass[variant]} ${
        size === 'icon' ? 'h-10 w-10 shrink-0 px-0! py-0!' : ''
      } ${className}`.trim()}
      disabled={disabled || isReadonly || loading}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (loading) {
          return
        }
        triggerHaptic('light')
        onClick?.(event)
      }}
      {...props}
    >
      {iconPosition === 'start' ? iconNode : null}
      {children}
      {iconPosition === 'end' ? iconNode : null}
    </button>
  )
}
