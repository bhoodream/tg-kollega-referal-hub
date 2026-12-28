import { createContext, useContext } from 'react'
import type { SessionResponse } from '../lib/types'

export type AppSessionContextValue = {
  session: SessionResponse | null
  isLoading: boolean
  error: string | null
  refresh: (options?: { force?: boolean }) => Promise<void>
}

export const AppSessionContext = createContext<AppSessionContextValue | null>(null)

export const useAppSession = (): AppSessionContextValue => {
  const value = useContext(AppSessionContext)
  if (!value) {
    throw new Error('useAppSession must be used within AppSessionProvider')
  }
  return value
}
