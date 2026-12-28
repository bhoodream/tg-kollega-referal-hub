import { useEffect, useState } from 'react'
import type { AppTab } from '../lib/constants'
import { resolveAppTab } from '../lib/appRoutes'

export function useAppTab(initialTab: AppTab): AppTab {
  const [tab, setTab] = useState(initialTab)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    const syncFromLocation = () => {
      const resolved = resolveAppTab(window.location.pathname)
      if (resolved) {
        setTab(resolved)
      }
    }

    document.addEventListener('astro:page-load', syncFromLocation)
    return () => document.removeEventListener('astro:page-load', syncFromLocation)
  }, [])

  return tab
}
