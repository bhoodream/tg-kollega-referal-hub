import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearTelegramProxyConfigCacheForTests } from './telegramProxy'

const { undiciFetchMock, proxyAgentMock } = vi.hoisted(() => ({
  undiciFetchMock: vi.fn(),
  proxyAgentMock: vi.fn(),
}))

vi.mock('undici', () => ({
  fetch: undiciFetchMock,
  ProxyAgent: class ProxyAgent {
    constructor(public readonly url: string) {
      proxyAgentMock(url)
    }
  },
}))

describe('telegramFetch', () => {
  const envBackup = { ...process.env }

  beforeEach(() => {
    clearTelegramProxyConfigCacheForTests()
    process.env = { ...envBackup }
    undiciFetchMock.mockReset()
    proxyAgentMock.mockReset()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('direct', { status: 200 })),
    )
  })

  afterEach(() => {
    process.env = envBackup
    clearTelegramProxyConfigCacheForTests()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('uses global fetch when proxy is not configured', async () => {
    delete process.env.TELEGRAM_HTTPS_PROXY
    delete process.env.HTTPS_PROXY
    delete process.env.HTTP_PROXY

    const { telegramFetch } = await import('./telegramFetch')
    await telegramFetch('https://api.telegram.org/bot/token/getMe')

    expect(globalThis.fetch).toHaveBeenCalledOnce()
    expect(undiciFetchMock).not.toHaveBeenCalled()
  })

  it('uses undici fetch with ProxyAgent when TELEGRAM_HTTPS_PROXY is set', async () => {
    process.env.TELEGRAM_HTTPS_PROXY = 'http://vpn-proxy:10809'
    undiciFetchMock.mockResolvedValue(new Response('proxied', { status: 200 }))

    const { telegramFetch, clearTelegramFetchAgentForTests } = await import('./telegramFetch')
    clearTelegramFetchAgentForTests()

    await telegramFetch('https://api.telegram.org/bot/token/getChatMember', { method: 'POST' })

    expect(proxyAgentMock).toHaveBeenCalledWith('http://vpn-proxy:10809')
    expect(undiciFetchMock).toHaveBeenCalledWith(
      'https://api.telegram.org/bot/token/getChatMember',
      expect.objectContaining({
        method: 'POST',
        dispatcher: expect.objectContaining({ url: 'http://vpn-proxy:10809' }),
      }),
    )
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })
})
