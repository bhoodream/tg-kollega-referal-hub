import { apiFetch } from './apiClient'
import type { SessionResponse } from './types'

type SessionRequest = {
  initData: string
  signal?: AbortSignal
}

let sessionPromise: Promise<SessionResponse> | null = null
let sessionRequestKey = ''

const buildSessionRequestKey = (initData: string): string => initData

export const fetchSession = async ({
  initData,
  signal,
}: SessionRequest): Promise<SessionResponse> => {
  const requestKey = buildSessionRequestKey(initData)

  if (sessionPromise && sessionRequestKey === requestKey) {
    return sessionPromise
  }

  sessionRequestKey = requestKey
  sessionPromise = apiFetch<SessionResponse>('/api/auth/session', {
    method: 'POST',
    body: { initData },
    signal,
  }).finally(() => {
    sessionPromise = null
    sessionRequestKey = ''
  })

  return sessionPromise
}

export const resetSessionCache = (): void => {
  sessionPromise = null
  sessionRequestKey = ''
}
