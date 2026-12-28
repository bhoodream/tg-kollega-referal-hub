import React, { useCallback, useEffect, useRef, useState } from 'react'
import { getOptionalEnv } from '@revolyutsiya/toolkit'
import { ensureInitDataSignatureParam } from '../lib/initDataSignatureParam'
import { isAbortError, setTelegramInitData } from '../lib/apiClient'
import { resolveTelegramInitData } from '../lib/resolveTelegramInitData'
import { fetchSession, resetSessionCache } from '../lib/sessionClient'
import type { HubPublicConfig } from '../lib/hubConfig'
import type { SessionResponse } from '../lib/types'
import { UI_ERRORS } from '../lib/uiLabels'
import { AppSessionContext } from '../context/AppSessionContext'

type AppSessionProviderProps = {
  children: React.ReactNode
  initialHubConfig: HubPublicConfig
}

export const AppSessionProvider: React.FC<AppSessionProviderProps> = ({
  children,
  initialHubConfig: _initialHubConfig,
}) => {
  const [session, setSession] = useState<SessionResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refreshRequestId = useRef(0)

  const refresh = useCallback(async (options?: { force?: boolean; signal?: AbortSignal }) => {
    const requestId = ++refreshRequestId.current
    const isStale = () => requestId !== refreshRequestId.current

    setIsLoading(true)
    setError(null)
    try {
      let initData = resolveTelegramInitData()
      if (!initData && import.meta.env.DEV) {
        const devInitData = getOptionalEnv('PUBLIC_DEV_TELEGRAM_INIT_DATA') ?? ''
        initData = ensureInitDataSignatureParam(devInitData)
      }

      if (!initData) {
        throw new Error(UI_ERRORS.initDataUnavailable)
      }

      setTelegramInitData(initData)
      if (options?.force) {
        resetSessionCache()
      }
      const data = await fetchSession({ initData, signal: options?.signal })
      if (isStale()) {
        return
      }
      setSession(data)
    } catch (err) {
      if (isStale() || isAbortError(err)) {
        return
      }
      const message = err instanceof Error ? err.message : UI_ERRORS.loadSession
      setError(message)
      setSession(null)
    } finally {
      if (!isStale()) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void refresh({ signal: controller.signal })
    return () => {
      controller.abort()
    }
  }, [refresh])

  return (
    <AppSessionContext.Provider value={{ session, isLoading, error, refresh }}>
      {children}
    </AppSessionContext.Provider>
  )
}
