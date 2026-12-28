import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppStackEntry } from './appStackTypes'
import * as appNavigation from './appNavigation'
import {
  executePostActionTarget,
  resolvePostActionTarget,
} from './appPostActionNavigation'
import { clearPendingStackEntry, consumePendingStackEntry } from './pendingStackNavigation'

describe('resolvePostActionTarget', () => {
  describe('request.statusChanged', () => {
    it('stays on detail when referrer marks request as seen', () => {
      expect(
        resolvePostActionTarget({
          type: 'request.statusChanged',
          status: 'seen',
          direction: 'incoming',
        }),
      ).toEqual({ kind: 'stay' })
    })

    it('pops to hub when referrer marks request as referred', () => {
      expect(
        resolvePostActionTarget({
          type: 'request.statusChanged',
          status: 'referred',
          direction: 'incoming',
        }),
      ).toEqual({ kind: 'pop' })
    })

    it('pops to hub for terminal incoming statuses', () => {
      for (const status of ['rejected', 'completed'] as const) {
        expect(
          resolvePostActionTarget({
            type: 'request.statusChanged',
            status,
            direction: 'incoming',
          }),
        ).toEqual({ kind: 'pop' })
      }
    })

    it('pops to hub for outgoing terminal statuses', () => {
      for (const status of ['completed', 'withdrawn'] as const) {
        expect(
          resolvePostActionTarget({
            type: 'request.statusChanged',
            status,
            direction: 'outgoing',
          }),
        ).toEqual({ kind: 'pop' })
      }
    })
  })

  describe('request.created', () => {
    it('switches to requests tab and opens outgoing request detail', () => {
      expect(
        resolvePostActionTarget({
          type: 'request.created',
          requestId: 'req-1',
        }),
      ).toEqual({
        kind: 'switchTab',
        tab: 'requests',
        stackEntry: { id: 'request', requestId: 'req-1', direction: 'outgoing' },
      })
    })
  })

  describe('opportunity.created', () => {
    it('opens published opportunity detail from hub', () => {
      expect(
        resolvePostActionTarget({
          type: 'opportunity.created',
          opportunityId: 'opp-1',
          status: 'published',
        }),
      ).toEqual({
        kind: 'resetAndPush',
        entry: { id: 'opportunity', opportunityId: 'opp-1' },
      })
    })

    it('pops to hub when saving a draft', () => {
      expect(
        resolvePostActionTarget({
          type: 'opportunity.created',
          opportunityId: 'opp-1',
          status: 'draft',
        }),
      ).toEqual({ kind: 'pop' })
    })
  })

  describe('opportunity.updated', () => {
    it('pops to previous stack frame regardless of depth', () => {
      const fromStack: AppStackEntry[] = [
        { id: 'opportunity', opportunityId: 'opp-1' },
        { id: 'opportunity-form', opportunityId: 'opp-1' },
      ]

      expect(
        resolvePostActionTarget({
          type: 'opportunity.updated',
          fromStack,
        }),
      ).toEqual({ kind: 'pop' })
    })
  })

  describe('opportunity.deleted', () => {
    it('pops to opportunities hub list', () => {
      expect(
        resolvePostActionTarget({ type: 'opportunity.deleted' }),
      ).toEqual({ kind: 'pop' })
    })
  })
})

describe('executePostActionTarget', () => {
  afterEach(() => {
    clearPendingStackEntry()
    vi.restoreAllMocks()
  })

  it('does nothing for stay', () => {
    const pop = vi.fn()
    const push = vi.fn()
    const reset = vi.fn()

    executePostActionTarget({ kind: 'stay' }, { pop, push, reset, currentTab: 'requests' })

    expect(pop).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
    expect(reset).not.toHaveBeenCalled()
  })

  it('resets and pushes for published opportunity create', () => {
    const pop = vi.fn()
    const push = vi.fn()
    const reset = vi.fn()
    const entry: AppStackEntry = { id: 'opportunity', opportunityId: 'opp-1' }

    executePostActionTarget({ kind: 'resetAndPush', entry }, { pop, push, reset, currentTab: 'opportunities' })

    expect(reset).toHaveBeenCalledOnce()
    expect(push).toHaveBeenCalledWith(entry)
    expect(pop).not.toHaveBeenCalled()
  })

  it('schedules stack entry and navigates when switching tabs', () => {
    const navigateToAppRoute = vi
      .spyOn(appNavigation, 'navigateToAppRoute')
      .mockImplementation(() => {})

    const pop = vi.fn()
    const push = vi.fn()
    const reset = vi.fn()
    const stackEntry: AppStackEntry = {
      id: 'request',
      requestId: 'req-1',
      direction: 'outgoing',
    }

    executePostActionTarget(
      { kind: 'switchTab', tab: 'requests', stackEntry },
      { pop, push, reset, currentTab: 'opportunities' },
    )

    expect(consumePendingStackEntry()).toEqual(stackEntry)
    expect(navigateToAppRoute).toHaveBeenCalledWith('/requests')
    expect(reset).not.toHaveBeenCalled()
  })

  it('resets and pushes immediately when already on target tab', () => {
    const pop = vi.fn()
    const push = vi.fn()
    const reset = vi.fn()
    const stackEntry: AppStackEntry = {
      id: 'request',
      requestId: 'req-1',
      direction: 'outgoing',
    }

    executePostActionTarget(
      { kind: 'switchTab', tab: 'requests', stackEntry },
      { pop, push, reset, currentTab: 'requests' },
    )

    expect(reset).toHaveBeenCalledOnce()
    expect(push).toHaveBeenCalledWith(stackEntry)
    expect(consumePendingStackEntry()).toBeNull()
  })
})

