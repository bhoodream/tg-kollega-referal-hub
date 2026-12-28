import { useEffect } from 'react'
import { useAppStackContext } from '../context/AppStackContext'
import type { AppTab } from '../lib/constants'
import { consumePendingStackEntry } from '../lib/pendingStackNavigation'

export const useResetStackOnTabChange = (tab: AppTab) => {
  const { reset, push } = useAppStackContext()

  useEffect(() => {
    reset()
    const pending = consumePendingStackEntry()
    if (pending) {
      push(pending)
    }
  }, [tab, reset, push])
}
