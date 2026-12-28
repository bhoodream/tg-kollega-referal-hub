import { fetch as undiciFetch, ProxyAgent } from 'undici'
import { getTelegramHttpsProxy } from './telegramProxy'

let cachedProxyAgent: ProxyAgent | undefined | null = null

const getProxyAgent = (): ProxyAgent | undefined => {
  if (cachedProxyAgent !== null) {
    return cachedProxyAgent
  }

  const proxyUrl = getTelegramHttpsProxy()
  cachedProxyAgent = proxyUrl ? new ProxyAgent(proxyUrl) : undefined
  return cachedProxyAgent
}

export const telegramFetch = async (
  url: string | URL,
  init?: RequestInit,
): Promise<Response> => {
  const dispatcher = getProxyAgent()
  if (!dispatcher) {
    return fetch(url, init)
  }

  const response = await undiciFetch(url, {
    method: init?.method,
    headers: init?.headers,
    body: init?.body as string | undefined,
    dispatcher,
  })

  return response as unknown as Response
}

export const clearTelegramFetchAgentForTests = (): void => {
  cachedProxyAgent = null
}
