import React, { useEffect, useState } from 'react'
import { ThemeToggleButton } from '@revolyutsiya/uikit/ThemeToggleButton'
import { APP_CHROME_ICON_BUTTON_SM_CLASS } from '../lib/appUiTokens'
import { initTheme, toggleTheme } from '../lib/theme'
import { useTheme } from '../hooks/useTheme'
import { AppIcon } from './icons/AppIcon'

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [ready, setReady] = useState(false)
  const theme = useTheme()

  useEffect(() => {
    initTheme()
    setReady(true)
  }, [])

  const isDark = theme === 'dark'

  return (
    <ThemeToggleButton
      ready={ready}
      isDark={isDark}
      label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      title={isDark ? 'Светлая тема' : 'Тёмная тема'}
      onToggle={() => toggleTheme()}
      className={`${APP_CHROME_ICON_BUTTON_SM_CLASS} ${className}`.trim()}
    >
      <AppIcon name={isDark ? 'Moon' : 'Sun'} size="sm" />
    </ThemeToggleButton>
  )
}
