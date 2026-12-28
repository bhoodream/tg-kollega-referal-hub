import React from 'react'
import type { AppIconName } from '../../lib/appIconName'
import { AppIcon } from '../icons/AppIcon'

type AppSectionProps = {
  title: string
  icon?: AppIconName
  titleAction?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export const AppSection: React.FC<AppSectionProps> = ({
  title,
  icon,
  titleAction,
  action,
  children,
  className = '',
}) => (
  <section className={`space-y-2 ${className}`.trim()}>
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex min-w-0 items-center gap-2 text-base font-semibold text-ink">
        {icon ? <AppIcon name={icon} size="sm" className="shrink-0 text-accent" /> : null}
        <span className="truncate">{title}</span>
        {titleAction ? <span className="shrink-0">{titleAction}</span> : null}
      </h2>
      {action}
    </div>
    {children}
  </section>
)
