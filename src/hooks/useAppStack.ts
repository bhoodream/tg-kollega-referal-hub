import { useCallback, useState } from 'react'
import type { AppStackEntry } from '../lib/appStackTypes'
import { stackEntryKey } from '../lib/appStackTypes'

export type UseAppStackResult = {
  entries: AppStackEntry[]
  isEmpty: boolean
  push: (entry: AppStackEntry) => void
  pop: () => void
  reset: () => void
  top: AppStackEntry | null
}

export const useAppStack = (): UseAppStackResult => {
  const [entries, setEntries] = useState<AppStackEntry[]>([])

  const push = useCallback((entry: AppStackEntry) => {
    setEntries((current) => {
      const key = stackEntryKey(entry)
      const withoutDuplicate = current.filter((item) => stackEntryKey(item) !== key)
      return [...withoutDuplicate, entry]
    })
  }, [])

  const pop = useCallback(() => {
    setEntries((current) => (current.length ? current.slice(0, -1) : current))
  }, [])

  const reset = useCallback(() => {
    setEntries([])
  }, [])

  return {
    entries,
    isEmpty: entries.length === 0,
    push,
    pop,
    reset,
    top: entries.length ? entries[entries.length - 1]! : null,
  }
}
