import type { AppStackEntry } from './appStackTypes'

let pendingEntry: AppStackEntry | null = null

export function schedulePendingStackEntry(entry: AppStackEntry): void {
  pendingEntry = entry
}

export function consumePendingStackEntry(): AppStackEntry | null {
  const entry = pendingEntry
  pendingEntry = null
  return entry
}

export function clearPendingStackEntry(): void {
  pendingEntry = null
}
