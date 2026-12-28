import React from 'react'
import { APP_STACK_HEADER_CLASS, APP_CHROME_ICON_BUTTON_SM_CLASS } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'

type AppStackHeaderProps = {
  title: string
  onBack: () => void
  action?: React.ReactNode
}

export const AppStackHeader: React.FC<AppStackHeaderProps> = ({ title, onBack, action }) => (
  <header className={APP_STACK_HEADER_CLASS}>
    <button
      type="button"
      aria-label="Назад"
      className={APP_CHROME_ICON_BUTTON_SM_CLASS}
      onClick={onBack}
    >
      <AppIcon name="ChevronLeft" size="sm" />
    </button>
    <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-ink">{title}</h1>
    {action ? <div className="shrink-0">{action}</div> : <span className="w-9" />}
  </header>
)
