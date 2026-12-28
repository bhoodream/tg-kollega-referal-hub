import { render, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getDefaultHubPublicPolicies,
  getDefaultSupportPublicConfig,
  type HubPublicConfig,
} from '../lib/hubConfig'
import type { SessionResponse } from '../lib/types'
import { AppShell } from './AppShell'

const OPPORTUNITY_ID = '11111111-1111-4111-8111-111111111111'
const REQUEST_ID = '22222222-2222-4222-8222-222222222222'

const opportunityTarget = {
  path: '/opportunities',
  stackEntry: { id: 'opportunity' as const, opportunityId: OPPORTUNITY_ID },
}

const sessionState = vi.hoisted(() => ({
  isLoading: false,
  error: null as string | null,
  refresh: vi.fn(),
  session: {
    member: {
      id: 'member-1',
      telegram_id: 1,
      display_name: 'Ada',
      role: 'candidate',
    },
    profile: null,
  } as SessionResponse,
}))

const startParam = vi.hoisted(() => ({ value: '' }))

const probeReferralRequestDirection = vi.hoisted(() => vi.fn())
const fetchReferralRequestLookup = vi.hoisted(() => vi.fn())
const navigateMiniappStartTarget = vi.hoisted(() => vi.fn())
const parseMiniappStartParam = vi.hoisted(() => vi.fn())
const resolveMiniappStartTarget = vi.hoisted(() => vi.fn())
const readTelegramWebAppStartParam = vi.hoisted(() => vi.fn())

vi.mock('./AppSessionProvider', () => ({
  AppSessionProvider: ({ children }: { children: ReactNode }) => children,
}))

vi.mock('./QueryProvider', () => ({
  QueryProvider: ({ children }: { children: ReactNode }) => children,
}))

vi.mock('../context/AppSessionContext', () => ({
  useAppSession: () => sessionState,
}))

vi.mock('../hooks/useHubPublicConfig', () => ({
  useHubPublicConfig: (fallback: HubPublicConfig) => fallback,
}))

vi.mock('../hooks/useTabActionCounts', () => ({
  useTabActionCounts: () => ({}),
}))

vi.mock('../lib/telegramChrome', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/telegramChrome')>()
  return { ...actual, initTelegramChrome: () => () => undefined }
})

vi.mock('./HomeHubView', () => ({ HomeHubView: () => null }))
vi.mock('./OpportunitiesHubView', () => ({ OpportunitiesHubView: () => null }))
vi.mock('./RequestsHubView', () => ({ RequestsHubView: () => null }))
vi.mock('./MembersHubView', () => ({ MembersHubView: () => null }))
vi.mock('./AppFloatingChrome', () => ({ AppFloatingChrome: () => null }))
vi.mock('./AppModeBar', () => ({ AppModeBar: () => null }))
vi.mock('./AppFloatingNav', () => ({ AppFloatingNav: () => null }))
vi.mock('./AppStackRenderer', () => ({ AppStackLayer: () => null }))
vi.mock('./AppToaster', () => ({ AppToaster: () => null }))

vi.mock('../lib/probeReferralRequestDirection', () => ({
  probeReferralRequestDirection,
}))

vi.mock('../lib/fetchReferralRequests', () => ({
  fetchReferralRequestLookup,
}))

vi.mock('../lib/appNavigation', () => ({
  navigateMiniappStartTarget,
  parseMiniappStartParam,
  readTelegramWebAppStartParam,
  resolveMiniappStartTarget,
}))

const hubConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
}

const renderShell = () =>
  render(
    <AppShell
      tab="home"
      initialHubConfig={hubConfig}
    />,
  )

describe('AppShell start-param effect', () => {
  beforeEach(() => {
    sessionState.isLoading = false
    sessionState.error = null
    sessionState.session = {
      member: {
        id: 'member-1',
        telegram_id: 1,
        display_name: 'Ada',
        role: 'candidate',
      },
      profile: null,
    }
    startParam.value = `opp_${OPPORTUNITY_ID}`
    readTelegramWebAppStartParam.mockImplementation(() => startParam.value)
    parseMiniappStartParam.mockImplementation((value?: string | null) => {
      const raw = (value ?? '').trim()
      if (raw.startsWith('opp_')) {
        return { kind: 'opportunity', id: raw.slice(4) }
      }
      if (raw.startsWith('req_')) {
        return { kind: 'request', id: raw.slice(4) }
      }
      return null
    })
    resolveMiniappStartTarget.mockImplementation(
      (
        payload: { kind: 'opportunity' | 'request'; id: string },
        requestDirection?: 'incoming' | 'outgoing' | null,
      ) => {
        if (payload.kind === 'opportunity') {
          return opportunityTarget
        }
        if (requestDirection !== 'incoming' && requestDirection !== 'outgoing') {
          return null
        }
        return {
          path: '/requests',
          stackEntry: {
            id: 'request',
            requestId: payload.id,
            direction: requestDirection,
          },
        }
      },
    )
    probeReferralRequestDirection.mockResolvedValue('incoming')
  })

  it('navigates once to the opportunity card for an opportunity payload', async () => {
    renderShell()

    await waitFor(() => {
      expect(navigateMiniappStartTarget).toHaveBeenCalledTimes(1)
    })
    expect(navigateMiniappStartTarget).toHaveBeenCalledWith(
      opportunityTarget,
      expect.objectContaining({
        reset: expect.any(Function),
        push: expect.any(Function),
      }),
    )
    expect(probeReferralRequestDirection).not.toHaveBeenCalled()
  })

  it('does not re-apply the start param on a second effect run', async () => {
    const { rerender } = renderShell()

    await waitFor(() => {
      expect(navigateMiniappStartTarget).toHaveBeenCalledTimes(1)
    })

    sessionState.session = {
      ...sessionState.session,
      member: { ...sessionState.session.member },
    }
    rerender(
      <AppShell
        tab="home"
        initialHubConfig={hubConfig}
      />,
    )

    expect(readTelegramWebAppStartParam).toHaveBeenCalledTimes(1)
    expect(navigateMiniappStartTarget).toHaveBeenCalledTimes(1)
  })

  it('does not navigate or crash when the direction probe rejects', async () => {
    startParam.value = `req_${REQUEST_ID}`
    probeReferralRequestDirection.mockRejectedValue(new Error('network'))

    expect(() => renderShell()).not.toThrow()

    await waitFor(() => {
      expect(probeReferralRequestDirection).toHaveBeenCalledWith(
        REQUEST_ID,
        fetchReferralRequestLookup,
      )
    })
    expect(navigateMiniappStartTarget).not.toHaveBeenCalled()
  })

  it('does not navigate when the probe returns null for an unknown id', async () => {
    startParam.value = `req_${REQUEST_ID}`
    probeReferralRequestDirection.mockResolvedValue(null)

    renderShell()

    await waitFor(() => {
      expect(probeReferralRequestDirection).toHaveBeenCalledWith(
        REQUEST_ID,
        fetchReferralRequestLookup,
      )
    })
    expect(resolveMiniappStartTarget).toHaveBeenCalledWith(
      { kind: 'request', id: REQUEST_ID },
      null,
    )
    expect(navigateMiniappStartTarget).not.toHaveBeenCalled()
  })
})
