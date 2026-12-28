import React from 'react'
import { APP_FLOATING_BAR_CLASS } from '../../lib/appUiTokens'

type AppFloatingBarProps = {
  children: React.ReactNode
  className?: string
}

export const AppFloatingBar: React.FC<AppFloatingBarProps> = ({ children, className = '' }) => (
  <div className={`${APP_FLOATING_BAR_CLASS} ${className}`.trim()}>{children}</div>
)
