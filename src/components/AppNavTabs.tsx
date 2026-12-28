import React from 'react'
import { APP_TABS, type AppTab } from '../lib/constants'
import { APP_BOTTOM_NAV_CLASS, APP_BOTTOM_TAB_ACTIVE_CLASS, APP_BOTTOM_TAB_CLASS } from '../lib/appUiTokens'
import { AppIcon } from './icons/AppIcon'

type AppNavTabsProps = {
  active: AppTab
}

export const AppNavTabs: React.FC<AppNavTabsProps> = ({ active }) => (
  <nav
    className={`${APP_BOTTOM_NAV_CLASS} grid grid-cols-4`}
    aria-label="Разделы"
  >
    {APP_TABS.map((tab) => {
      const isActive = tab.id === active
      return (
        <a
          key={tab.id}
          href={tab.path}
          aria-current={isActive ? 'page' : undefined}
          className={`${APP_BOTTOM_TAB_CLASS} ${isActive ? APP_BOTTOM_TAB_ACTIVE_CLASS : ''}`}
        >
          <AppIcon name={tab.icon} size="sm" />
          <span>{tab.label}</span>
        </a>
      )
    })}
  </nav>
)
