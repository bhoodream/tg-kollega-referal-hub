import React, { useEffect, useRef } from 'react'
import type { HubPublicConfig } from '../lib/hubConfig'
import type { AppTab } from '../lib/constants'
import { useAppTab } from '../hooks/useAppTab'
import { useResetStackOnTabChange } from '../hooks/useResetStackOnTabChange'
import { useAppPerspective } from '../hooks/useAppPerspective'
import { useHubPublicConfig } from '../hooks/useHubPublicConfig'
import { buildAppMainClass, APP_FLOATING_CHROME_LAYER_CLASS } from '../lib/appUiTokens'
import { initTelegramChrome } from '../lib/telegramChrome'
import { HubConfigContext } from '../context/HubConfigContext'
import { AppStackProvider, useAppStackContext } from '../context/AppStackContext'
import { AppFloatingChrome } from './AppFloatingChrome'
import { AppModeBar } from './AppModeBar'
import { AppFloatingNav } from './AppFloatingNav'
import { AppSessionProvider } from './AppSessionProvider'
import { QueryProvider } from './QueryProvider'
import { AppToaster } from './AppToaster'
import { useAppSession } from '../context/AppSessionContext'
import { ErrorState, LoadingState } from './StatusPanels'
import { OpportunitiesHubView } from './OpportunitiesHubView'
import { RequestsHubView } from './RequestsHubView'
import { HomeHubView } from './HomeHubView'
import { MembersHubView } from './MembersHubView'
import { AppStackLayer } from './AppStackRenderer'
import { useTabActionCounts } from '../hooks/useTabActionCounts'
import { resolveHeaderBadges } from '../lib/headerBadges'
import {
  navigateMiniappStartTarget,
  parseMiniappStartParam,
  readTelegramWebAppStartParam,
  resolveMiniappStartTarget,
} from '../lib/appNavigation'
import { fetchReferralRequestLookup } from '../lib/fetchReferralRequests'
import { probeReferralRequestDirection } from '../lib/probeReferralRequestDirection'

const AppChromeLayer: React.FC<{
  perspective: ReturnType<typeof useAppPerspective>[0]
  setPerspective: ReturnType<typeof useAppPerspective>[1]
  hubConfig: HubPublicConfig
}> = ({ perspective, setPerspective, hubConfig }) => {
  const hasModeBar = resolveHeaderBadges(hubConfig).length > 0

  return (
    <div className={APP_FLOATING_CHROME_LAYER_CLASS}>
      {hasModeBar ? <AppModeBar /> : null}
      <AppFloatingChrome
        perspective={perspective}
        onPerspectiveChange={setPerspective}
        branding={hubConfig.branding}
        hasModeBar={hasModeBar}
      />
    </div>
  )
}

type AppShellProps = {
  tab: AppTab
  initialHubConfig: HubPublicConfig
}

const AppShellFrame: React.FC<{
  tab: AppTab
  perspective: ReturnType<typeof useAppPerspective>[0]
  setPerspective: ReturnType<typeof useAppPerspective>[1]
  hubConfig: HubPublicConfig
}> = ({ tab, perspective, setPerspective, hubConfig }) => {
  const { isEmpty, reset, push } = useAppStackContext()
  const { isLoading, error, refresh, session } = useAppSession()
  const queriesEnabled = !isLoading && Boolean(session)
  const tabBadges = useTabActionCounts(perspective, queriesEnabled)
  const hasModeBar = resolveHeaderBadges(hubConfig).length > 0
  const mainClassName = buildAppMainClass(hasModeBar)
  const startParamApplied = useRef(false)

  useResetStackOnTabChange(tab)

  useEffect(() => {
    if (isLoading || !session || startParamApplied.current) {
      return
    }

    startParamApplied.current = true
    const payload = parseMiniappStartParam(readTelegramWebAppStartParam())
    if (!payload) {
      return
    }

    const openTarget = (requestDirection?: 'incoming' | 'outgoing' | null) => {
      const target = resolveMiniappStartTarget(payload, requestDirection)
      if (!target) {
        return
      }
      navigateMiniappStartTarget(target, { reset, push })
    }

    if (payload.kind === 'opportunity') {
      openTarget()
      return
    }

    void (async () => {
      try {
        const direction = await probeReferralRequestDirection(
          payload.id,
          fetchReferralRequestLookup,
        )
        openTarget(direction)
      } catch {
        return
      }
    })()
  }, [isLoading, session, reset, push])

  const mainContent = isLoading ? (
    <LoadingState tab={tab} />
  ) : error ? (
    <ErrorState
      message={error}
      onRetry={() => void refresh({ force: true })}
    />
  ) : (
    <>
      {tab === 'home' ? <HomeHubView perspective={perspective} /> : null}
      {tab === 'opportunities' ? <OpportunitiesHubView perspective={perspective} /> : null}
      {tab === 'requests' ? <RequestsHubView perspective={perspective} /> : null}
      {tab === 'members' ? <MembersHubView perspective={perspective} /> : null}
    </>
  )

  return (
    <>
      {!isEmpty ? null : (
        <AppChromeLayer
          perspective={perspective}
          setPerspective={setPerspective}
          hubConfig={hubConfig}
        />
      )}
      <main className={mainClassName}>{mainContent}</main>
      {!isEmpty ? null : (
        <AppFloatingNav
          active={tab}
          badges={tabBadges}
        />
      )}
      <AppStackLayer perspective={perspective} />
    </>
  )
}

const AppShellContent: React.FC<AppShellProps> = ({ tab: initialTab, initialHubConfig }) => {
  const tab = useAppTab(initialTab)
  const [perspective, setPerspective] = useAppPerspective()
  const hubConfig = useHubPublicConfig(initialHubConfig)

  useEffect(() => {
    return initTelegramChrome()
  }, [])

  return (
    <HubConfigContext.Provider value={hubConfig}>
      <AppStackProvider>
        <div className="relative flex h-dvh flex-col overflow-hidden bg-bg">
          <AppShellFrame
            tab={tab}
            perspective={perspective}
            setPerspective={setPerspective}
            hubConfig={hubConfig}
          />
          <AppToaster />
        </div>
      </AppStackProvider>
    </HubConfigContext.Provider>
  )
}

export const AppShell: React.FC<AppShellProps> = ({ tab, initialHubConfig }) => (
  <AppSessionProvider initialHubConfig={initialHubConfig}>
    <QueryProvider>
      <AppShellContent
        tab={tab}
        initialHubConfig={initialHubConfig}
      />
    </QueryProvider>
  </AppSessionProvider>
)
