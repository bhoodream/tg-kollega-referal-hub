import React from 'react'
import type { AppIconName } from '../lib/appIconName'
import { triggerHaptic } from '../lib/telegramChrome'
import { AppIcon } from './icons/AppIcon'

type HomeAction = {
  id: string
  label: string
  icon: AppIconName
  onPress: () => void
  disabled?: boolean
  actionMark?: boolean
}

type HomeActionStripProps = {
  actions: HomeAction[]
}

export const HomeActionStrip: React.FC<HomeActionStripProps> = ({ actions }) => (
  <div className={`grid gap-2 ${actions.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
    {actions.map((action) => (
      <button
        key={action.id}
        type="button"
        disabled={action.disabled}
        onClick={() => {
          if (action.disabled) {
            return
          }
          triggerHaptic('light')
          action.onPress()
        }}
        className="relative flex flex-col items-center gap-1.5 rounded-2xl border border-border/35 bg-surface/90 px-3 py-3 text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
      >
        {action.actionMark ? (
          <span
            className="pointer-events-none absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger ring-2 ring-surface"
            aria-hidden
          />
        ) : null}
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
          <AppIcon name={action.icon} size="sm" />
        </span>
        <span className="text-xs font-medium">{action.label}</span>
      </button>
    ))}
  </div>
)
