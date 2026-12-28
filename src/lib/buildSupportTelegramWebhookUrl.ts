export const buildSupportTelegramWebhookUrl = (webAppBaseUrl: string): string => {
  const base = webAppBaseUrl.trim().replace(/\/+$/, '')
  if (!base) {
    throw new Error('TELEGRAM_WEBAPP_URL is required')
  }
  return `${base}/api/support/telegram-webhook`
}
