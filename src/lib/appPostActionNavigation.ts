import type { AppTab } from './constants'
import type { AppStackEntry } from './appStackTypes'
import { appTabToPath } from './appRoutes'
import { navigateToAppRoute } from './appNavigation'
import { schedulePendingStackEntry } from './pendingStackNavigation'
import type { OpportunityStatus, ReferralRequestStatus } from './types'

export type PostActionTarget =
  | { kind: 'stay' }
  | { kind: 'pop' }
  | { kind: 'resetAndPush'; entry: AppStackEntry }
  | { kind: 'switchTab'; tab: AppTab; stackEntry?: AppStackEntry }

export type PostActionEvent =
  | {
      type: 'request.statusChanged'
      status: ReferralRequestStatus
      direction: 'incoming' | 'outgoing'
    }
  | { type: 'request.created'; requestId: string }
  | {
      type: 'opportunity.created'
      opportunityId: string
      status: OpportunityStatus
    }
  | { type: 'opportunity.updated'; fromStack: AppStackEntry[] }
  | { type: 'opportunity.deleted' }

export function resolvePostActionTarget(event: PostActionEvent): PostActionTarget {
  switch (event.type) {
    case 'request.statusChanged':
      if (event.direction === 'incoming' && event.status === 'seen') {
        return { kind: 'stay' }
      }
      return { kind: 'pop' }

    case 'request.created':
      return {
        kind: 'switchTab',
        tab: 'requests',
        stackEntry: {
          id: 'request',
          requestId: event.requestId,
          direction: 'outgoing',
        },
      }

    case 'opportunity.created':
      if (event.status === 'published') {
        return {
          kind: 'resetAndPush',
          entry: { id: 'opportunity', opportunityId: event.opportunityId },
        }
      }
      return { kind: 'pop' }

    case 'opportunity.updated':
      return { kind: 'pop' }

    case 'opportunity.deleted':
      return { kind: 'pop' }
  }
}

export type PostActionExecutor = {
  pop: () => void
  push: (entry: AppStackEntry) => void
  reset: () => void
  currentTab: AppTab
}

export function executePostActionTarget(
  target: PostActionTarget,
  executor: PostActionExecutor,
): void {
  switch (target.kind) {
    case 'stay':
      return

    case 'pop':
      executor.pop()
      return

    case 'resetAndPush':
      executor.reset()
      executor.push(target.entry)
      return

    case 'switchTab':
      if (target.tab === executor.currentTab) {
        executor.reset()
        if (target.stackEntry) {
          executor.push(target.stackEntry)
        }
        return
      }

      if (target.stackEntry) {
        schedulePendingStackEntry(target.stackEntry)
      }
      navigateToAppRoute(appTabToPath(target.tab))
  }
}

export function navigateAfterPostAction(
  event: PostActionEvent,
  executor: PostActionExecutor,
): void {
  executePostActionTarget(resolvePostActionTarget(event), executor)
}
