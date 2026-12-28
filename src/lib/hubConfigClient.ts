import { apiFetch } from './apiClient'
import type { HubPublicConfig } from './hubConfig'

let configPromise: Promise<HubPublicConfig> | null = null

export const fetchHubPublicConfig = (): Promise<HubPublicConfig> => {
  if (!configPromise) {
    configPromise = apiFetch<HubPublicConfig>('/api/hub/config').finally(() => {
      configPromise = null
    })
  }

  return configPromise
}

export const resetHubPublicConfigCache = (): void => {
  configPromise = null
}
