import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import type { AppStackEntry } from '../lib/appStackTypes'
import { useAppStack, type UseAppStackResult } from '../hooks/useAppStack'
import { bindTelegramBackButton } from '../lib/telegramChrome'

type AppStackContextValue = UseAppStackResult

const AppStackContext = createContext<AppStackContextValue | null>(null)

export const AppStackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const stack = useAppStack()

  useEffect(() => bindTelegramBackButton(stack.isEmpty ? null : stack.pop), [stack.isEmpty, stack.pop])

  return <AppStackContext.Provider value={stack}>{children}</AppStackContext.Provider>
}

export const useAppStackContext = (): AppStackContextValue => {
  const context = useContext(AppStackContext)
  if (!context) {
    throw new Error('useAppStackContext must be used within AppStackProvider')
  }
  return context
}

export const useOptionalAppStackContext = (): AppStackContextValue | null => useContext(AppStackContext)

export const useOpenProfile = (): (() => void) => {
  const stack = useOptionalAppStackContext()
  return () => stack?.push({ id: 'profile' })
}

export type { AppStackEntry }
