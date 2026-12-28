import React from 'react'
import type { AppIconName } from '../lib/appIconName'
import { setTheme, type Theme } from '../lib/theme'
import { useTheme } from '../hooks/useTheme'
import { AppCard } from './ui/AppCard'
import { AppSegmentedControl } from './ui/AppSegmentedControl'

const THEME_OPTIONS: { value: Theme; label: string; icon: AppIconName }[] = [
  { value: 'light', label: 'Светлая', icon: 'Sun' },
  { value: 'dark', label: 'Tёмная', icon: 'Moon' },
]

export const ProfileThemeSettings: React.FC = () => {
  const theme = useTheme()

  return (
    <AppCard className="space-y-3">
      <p className="text-sm font-semibold text-ink">Оформление</p>
      <AppSegmentedControl
        value={theme}
        options={THEME_OPTIONS}
        onChange={setTheme}
        ariaLabel="Тема оформления"
      />
    </AppCard>
  )
}
