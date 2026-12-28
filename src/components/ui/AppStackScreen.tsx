import React from 'react'
import { APP_STACK_MAIN_CLASS } from '../../lib/appUiTokens'
import { AppStackHeader } from './AppStackHeader'

type AppStackScreenProps = {
  title: string
  onBack: () => void
  action?: React.ReactNode
  children: React.ReactNode
}

export const AppStackScreen: React.FC<AppStackScreenProps> = ({
  title,
  onBack,
  action,
  children,
}) => (
  <div className="flex h-full min-h-0 flex-col bg-bg">
    <AppStackHeader title={title} onBack={onBack} action={action} />
    <main className={APP_STACK_MAIN_CLASS}>{children}</main>
  </div>
)
