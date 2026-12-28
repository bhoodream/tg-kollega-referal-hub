import React from 'react'
import type { AppTab } from '../lib/constants'
import type { AppIconName } from '../lib/appIconName'
import { APP_EMPTY_STATE_CLASS, PAGE_GUTTER } from '../lib/appUiTokens'
import { AppButton } from './ui/AppButton'
import { AppIcon } from './icons/AppIcon'
import { HomeHubBootSkeleton } from './skeletons/HomeHubBootSkeleton'
import { HubBootSkeleton } from './skeletons/HubBootSkeleton'

type LoadingStateProps = {
  tab?: AppTab
  label?: string
}

export const LoadingState: React.FC<LoadingStateProps> = ({ tab = 'opportunities' }) =>
  tab === 'home' ? <HomeHubBootSkeleton /> : <HubBootSkeleton tab={tab} />

type ErrorStateProps = {
  message: string
  onRetry?: () => void
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => (
  <div className={`${PAGE_GUTTER} flex min-h-[40vh] items-center justify-center py-8`}>
    <div className="w-full max-w-md space-y-3 rounded-2xl border border-danger/30 bg-surface p-4 text-center">
      <p className="text-sm text-danger">{message}</p>
      {onRetry ? (
        <AppButton variant="primary" onClick={onRetry}>
          Повторить
        </AppButton>
      ) : null}
    </div>
  </div>
)

type EmptyStateProps = {
  message: string
  icon?: AppIconName
}

export const EmptyState: React.FC<EmptyStateProps> = ({ message, icon }) => (
  <div className={APP_EMPTY_STATE_CLASS}>
    {icon ? <AppIcon name={icon} size="md" className="text-ink-muted/60" /> : null}
    <p>{message}</p>
  </div>
)
