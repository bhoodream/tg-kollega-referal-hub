// @vitest-environment node
import { EventEmitter } from 'node:events'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import {
  devRouteWarmupPlugin,
  listDevWarmupTargets,
  warmDevRoutes,
} from './devRouteWarmup.mjs'

const apiDir = path.resolve(import.meta.dirname, '../src/pages/api')

const expectedTargets = [
  { path: '/api/auth/session', method: 'GET' },
  { path: '/api/dictionaries/warmup', method: 'GET' },
  { path: '/api/health', method: 'GET' },
  { path: '/api/hub/config', method: 'GET' },
  { path: '/api/hub/stats', method: 'GET' },
  { path: '/api/member', method: 'GET' },
  { path: '/api/members', method: 'GET' },
  { path: '/api/opportunities', method: 'GET' },
  { path: '/api/profile', method: 'GET' },
  { path: '/api/referral-feedback', method: 'GET' },
  { path: '/api/referral-requests', method: 'GET' },
  { path: '/api/support/my-totals', method: 'GET' },
  { path: '/api/support/stars-invoice', method: 'GET' },
  { path: '/api/support/telegram-webhook', method: 'GET' },
]

describe('listDevWarmupTargets', () => {
  it('lists every api route as a GET probe', async () => {
    await expect(listDevWarmupTargets(apiDir)).resolves.toEqual(expectedTargets)
  })
})

describe('warmDevRoutes', () => {
  it('sends no non-GET request', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return new Response(null, { status: 204 })
    })

    await warmDevRoutes({
      origin: 'http://127.0.0.1:4399',
      apiDir,
      fetchImpl,
      logger: { info: () => {}, error: () => {} },
    })

    expect(calls).toHaveLength(expectedTargets.length)
    for (const call of calls) {
      expect(call.init.method, call.url).toBe('GET')
      expect(call.init.body, call.url).toBeUndefined()
    }
  })

  it('probes the webhook with GET and continues after a failed route', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const errors: unknown[][] = []
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      if (url.endsWith('/api/hub/config')) throw new Error('warmup down')
      return new Response(null, { status: url.endsWith('telegram-webhook') ? 404 : 200 })
    })

    const result = await warmDevRoutes({
      origin: 'http://127.0.0.1:4399',
      apiDir,
      fetchImpl,
      logger: {
        info: () => {},
        error: (...args: unknown[]) => {
          errors.push(args)
        },
      },
    })

    const webhook = calls.find((call) => call.url.endsWith('/api/support/telegram-webhook'))
    expect(webhook?.init.method).toBe('GET')
    expect(webhook?.init.body).toBeUndefined()
    expect(errors).toHaveLength(1)
    expect(result).toEqual({ total: expectedTargets.length, failed: 1 })
  })

  it('does not count a webhook GET 404, handler is not executed, as a failed probe', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return new Response(null, {
        status: String(url).endsWith('telegram-webhook') ? 404 : 204,
      })
    })

    const result = await warmDevRoutes({
      origin: 'http://127.0.0.1:4399',
      apiDir,
      fetchImpl,
      logger: { info: () => {}, error: () => {} },
    })

    const webhook = calls.find((call) => call.url.endsWith('/api/support/telegram-webhook'))
    expect(webhook?.init.method).toBe('GET')
    expect(webhook?.init.body).toBeUndefined()
    expect(result).toEqual({ total: expectedTargets.length, failed: 0 })
  })
})

describe('devRouteWarmupPlugin', () => {
  it('warms routes after the dev server starts listening', async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 204 }))
    const httpServer = new EventEmitter() as EventEmitter & {
      listening: boolean
      address: () => { port: number }
    }
    httpServer.listening = false
    httpServer.address = () => ({ port: 4399 })
    const plugin = devRouteWarmupPlugin({
      apiDir,
      fetchImpl,
      logger: { info: () => {}, error: () => {} },
    })

    expect(plugin.apply).toBe('serve')
    plugin.configureServer({ httpServer })
    httpServer.emit('listening')

    await plugin.warming
    expect(fetchImpl).toHaveBeenCalledTimes(expectedTargets.length)
    expect(fetchImpl.mock.calls[0]?.[0]).toContain('http://127.0.0.1:4399/api/')
  })
})
