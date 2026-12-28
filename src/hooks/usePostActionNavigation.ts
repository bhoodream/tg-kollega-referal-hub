import { useCallback } from 'react'
import { useAppStackContext } from '../context/AppStackContext'
import { resolveAppTab } from '../lib/appRoutes'
import {
  navigateAfterPostAction,
  type PostActionEvent,
} from '../lib/appPostActionNavigation'

export function usePostActionNavigation() {
  const { pop, push, reset } = useAppStackContext()

  return useCallback(
    (event: PostActionEvent) => {
      const currentTab = resolveAppTab(window.location.pathname) ?? 'opportunities'
      navigateAfterPostAction(event, { pop, push, reset, currentTab })
    },
    [pop, push, reset],
  )
}
