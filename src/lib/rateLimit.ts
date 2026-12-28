import { getHubConfig } from './hubConfig'
import type { RateLimitConfig } from './hubPolicies'

export type RateLimitBucket = keyof RateLimitConfig

type WindowEntry = {
  timestamps: number[]
}

export type RateLimitStore = {
  consume: (key: string, bucket: RateLimitBucket, limit: number, windowMs: number) => boolean
  reset: () => void
}

const createInMemoryRateLimitStore = (): RateLimitStore => {
  const windows = new Map<string, WindowEntry>()

  return {
    consume(key, _bucket, limit, windowMs) {
      const now = Date.now()
      const entry = windows.get(key) ?? { timestamps: [] }
      entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs)

      if (entry.timestamps.length >= limit) {
        windows.set(key, entry)
        return false
      }

      entry.timestamps.push(now)
      windows.set(key, entry)
      return true
    },
    reset() {
      windows.clear()
    },
  }
}

let store: RateLimitStore = createInMemoryRateLimitStore()

export const setRateLimitStoreForTests = (next: RateLimitStore): void => {
  store = next
}

export const resetRateLimitStoreForTests = (): void => {
  store = createInMemoryRateLimitStore()
}

const WINDOW_MS = 60_000

export const getRateLimitForBucket = (bucket: RateLimitBucket): number =>
  getHubConfig().policies.rateLimits[bucket]

export const checkRateLimit = (
  telegramId: number,
  bucket: RateLimitBucket,
): { allowed: boolean; retryAfterSec: number } => {
  const limit = getRateLimitForBucket(bucket)
  const key = `${bucket}:${telegramId}`
  const allowed = store.consume(key, bucket, limit, WINDOW_MS)

  if (allowed) {
    return { allowed: true, retryAfterSec: 0 }
  }

  return { allowed: false, retryAfterSec: 60 }
}

export class RateLimitError extends Error {
  readonly retryAfterSec: number

  constructor(retryAfterSec: number) {
    super('Too many requests')
    this.name = 'RateLimitError'
    this.retryAfterSec = retryAfterSec
  }
}

export const assertRateLimit = (telegramId: number, bucket: RateLimitBucket): void => {
  const result = checkRateLimit(telegramId, bucket)
  if (!result.allowed) {
    throw new RateLimitError(result.retryAfterSec)
  }
}
