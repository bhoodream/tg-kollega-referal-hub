import React from 'react'
import { APP_TABS, type AppTab } from '../lib/constants'
import { formatTabBadgeCount } from '../lib/formatTabBadge'
import {
  APP_BOTTOM_NAV_CLASS,
  APP_FLOATING_NAV_INNER_CLASS,
  APP_BOTTOM_TAB_ACTIVE_CLASS,
  APP_BOTTOM_TAB_CLASS,
} from '../lib/appUiTokens'
import { AppIcon } from './icons/AppIcon'

type AppFloatingNavProps = {
  active: AppTab
  badges?: Partial<Record<AppTab, number>>
}

export const AppFloatingNav: React.FC<AppFloatingNavProps> = ({ active, badges = {} }) => (
  <nav className={`${APP_BOTTOM_NAV_CLASS} ${APP_FLOATING_NAV_INNER_CLASS} grid-cols-4`} aria-label="Разделы">
    {APP_TABS.map((tab) => {
      const isActive = tab.id === active
      const badgeLabel = formatTabBadgeCount(badges[tab.id] ?? 0)
      const ariaLabel = badgeLabel ? `${tab.label}, ${badgeLabel} действий` : tab.label

      return (
        <a
          key={tab.id}
          href={tab.path}
          aria-current={isActive ? 'page' : undefined}
          aria-label={ariaLabel}
          className={`${APP_BOTTOM_TAB_CLASS} relative rounded-[1.25rem] ${isActive ? APP_BOTTOM_TAB_ACTIVE_CLASS : ''}`}
        >
          <span className="relative">
            <AppIcon name={tab.icon} size="md" />
            {badgeLabel ? (
              <span className="absolute -right-2 -top-2 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white">
                {badgeLabel}
              </span>
            ) : null}
          </span>
          <span>{tab.label}</span>
        </a>
      )
    })}
  </nav>
)
