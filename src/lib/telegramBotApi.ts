import { getTelegramConfig } from './telegramConfig'
import { telegramFetch } from './telegramFetch'
import type { StarsInvoicePayload } from './starsInvoice'

export class TelegramBotApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TelegramBotApiError'
  }
}

const callTelegramBotApi = async <T>(
  method: string,
  body: Record<string, unknown>,
): Promise<T> => {
  const { botToken, apiBaseUrl } = getTelegramConfig()
  const response = await telegramFetch(`${apiBaseUrl}/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const payload = (await response.json()) as {
    ok?: boolean
    result?: T
    description?: string
  }

  if (!response.ok || !payload.ok || payload.result === undefined) {
    throw new TelegramBotApiError(payload.description ?? `Telegram ${method} failed`)
  }

  return payload.result
}

export const createStarsInvoiceLink = async (
  invoice: StarsInvoicePayload,
): Promise<string> => {
  const result = await callTelegramBotApi<string>('createInvoiceLink', invoice)
  if (typeof result !== 'string' || !result.trim()) {
    throw new TelegramBotApiError('Telegram createInvoiceLink returned empty link')
  }
  return result
}

export const answerPreCheckoutQuery = async (
  preCheckoutQueryId: string,
  ok = true,
): Promise<boolean> =>
  callTelegramBotApi<boolean>('answerPreCheckoutQuery', {
    pre_checkout_query_id: preCheckoutQueryId,
    ok,
  })

export const sendTelegramMessage = async (input: {
  chatId: number | string
  text: string
  disableWebPagePreview?: boolean
  parseMode?: 'HTML'
}): Promise<unknown> =>
  callTelegramBotApi('sendMessage', {
    chat_id: input.chatId,
    text: input.text,
    disable_web_page_preview: input.disableWebPagePreview ?? true,
    ...(input.parseMode ? { parse_mode: input.parseMode } : {}),
  })

export const setTelegramMyCommands = async (
  commands: Array<{ command: string; description: string }>,
): Promise<boolean> => callTelegramBotApi<boolean>('setMyCommands', { commands })

export const setTelegramWebhook = async (input: {
  url: string
  secretToken: string
  dropPendingUpdates?: boolean
}): Promise<boolean> =>
  callTelegramBotApi<boolean>('setWebhook', {
    url: input.url,
    secret_token: input.secretToken,
    drop_pending_updates: input.dropPendingUpdates ?? false,
  })

export const getTelegramWebhookInfo = async (): Promise<{
  url?: string
  has_custom_certificate?: boolean
  pending_update_count?: number
  last_error_message?: string
}> => callTelegramBotApi('getWebhookInfo', {})
