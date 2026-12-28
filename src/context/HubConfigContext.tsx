import { createContext, useContext } from 'react'
import type { HubPublicConfig, HubPublicPolicies } from '../lib/hubConfig'

export type HubConfigContextValue = HubPublicConfig

export const HubConfigContext = createContext<HubConfigContextValue | null>(null)

export const useHubConfig = (): HubConfigContextValue => {
  const value = useContext(HubConfigContext)
  if (!value) {
    throw new Error('useHubConfig must be used within HubConfigProvider')
  }
  return value
}

export const useHubPolicies = (): HubPublicPolicies => useHubConfig().policies
