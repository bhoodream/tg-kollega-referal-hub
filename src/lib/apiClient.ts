import { INIT_DATA_HEADER } from '../lib/constants'

let cachedInitData = ''

export const setTelegramInitData = (initData: string): void => {
  cachedInitData = initData
}

export const getTelegramInitData = (): string => cachedInitData

type ApiOptions = {
  method?: string
  body?: unknown
  formData?: FormData
  signal?: AbortSignal
}

export class ApiClientError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
  }
}

export const apiFetch = async <T>(path: string, options: ApiOptions = {}): Promise<T> => {
  const headers: Record<string, string> = {}
  if (cachedInitData) {
    headers[INIT_DATA_HEADER] = cachedInitData
  }

  const init: RequestInit = {
    method: options.method ?? (options.body || options.formData ? 'POST' : 'GET'),
    headers,
    signal: options.signal,
  }

  if (options.formData) {
    init.body = options.formData
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(options.body)
  }

  const response = await fetch(path, init)
  const payload = (await response.json()) as T & { error?: string }

  if (!response.ok) {
    throw new ApiClientError(payload.error ?? 'Request failed', response.status)
  }

  return payload
}

export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError'
