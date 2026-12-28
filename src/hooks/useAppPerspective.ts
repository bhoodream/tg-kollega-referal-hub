import { useCallback, useEffect, useState } from 'react'

export type AppPerspective = 'candidate' | 'referrer'

const STORAGE_KEY = 'tr-perspective'

const readStoredPerspective = (): AppPerspective => {
  if (typeof window === 'undefined') {
    return 'candidate'
  }

  const stored = window.sessionStorage.getItem(STORAGE_KEY)
  return stored === 'referrer' ? 'referrer' : 'candidate'
}

export const useAppPerspective = (): [AppPerspective, (value: AppPerspective) => void] => {
  const [perspective, setPerspectiveState] = useState<AppPerspective>(readStoredPerspective)

  const setPerspective = useCallback((value: AppPerspective) => {
    setPerspectiveState(value)
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(STORAGE_KEY, value)
    }
  }, [])

  useEffect(() => {
    setPerspectiveState(readStoredPerspective())
  }, [])

  return [perspective, setPerspective]
}
