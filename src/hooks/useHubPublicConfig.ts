import { useEffect, useRef, useState } from 'react'
import { fetchHubPublicConfig } from '../lib/hubConfigClient'
import type { HubPublicConfig } from '../lib/hubConfig'

export const useHubPublicConfig = (fallback: HubPublicConfig): HubPublicConfig => {
  const [config, setConfig] = useState(fallback)
  const hasLoadedRef = useRef(false)

  useEffect(() => {
    setConfig(fallback)
  }, [
    fallback.branding.name,
    fallback.branding.tagline,
    fallback.branding.greeting,
    fallback.appMode,
    fallback.readonly,
    fallback.statusBadge?.label,
    fallback.statusBadge?.tone,
    fallback.policies.quotas.maxRoleChangesPerDay,
  ])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      if (hasLoadedRef.current) {
        return
      }

      try {
        const data = await fetchHubPublicConfig()
        if (controller.signal.aborted) {
          return
        }
        hasLoadedRef.current = true
        setConfig(data)
      } catch {
        // keep fallback
      }
    }

    void load()

    const onPageLoad = () => {
      void load()
    }

    document.addEventListener('astro:page-load', onPageLoad)
    return () => {
      controller.abort()
      document.removeEventListener('astro:page-load', onPageLoad)
    }
  }, [])

  return config
}
