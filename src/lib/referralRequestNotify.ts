import { getHubConfig } from './hubConfig'
import { isUuid } from './publicIdGeneration'
import { sendTelegramMessage } from './telegramBotApi'

export type ReferralRequestNotifyInput = {
  referrerTelegramId: number
  candidateDisplayName: string
  opportunityTitle: string
  requestMessage?: string | null
  miniappUrl?: string
  repeat?: boolean
  requestId?: string | null
  opportunityId?: string | null
}

export type ReferralStatusNotifyInput = {
  candidateTelegramId: number
  status: 'referred' | 'rejected'
  opportunityTitle: string
  referrerDisplayName?: string | null
  miniappUrl?: string
  requestId?: string | null
  opportunityId?: string | null
}

export type ReferralCompletedNotifyInput = {
  telegramId: number
  counterpartName: string
  opportunityTitle: string
  miniappUrl?: string
  recipientRole: 'candidate' | 'referrer'
  requestId?: string | null
  opportunityId?: string | null
}

type NotifyOpenTarget = {
  miniappUrl?: string | null
  requestId?: string | null
  opportunityId?: string | null
}

const TELEGRAM_LINK_HOSTS = new Set(['t.me', 'telegram.me'])

export const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const normalizeNotifyValue = (value?: string | null): string =>
  (value ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim()

const resolveBotUsernameFromMiniappUrl = (miniappUrl?: string | null): string | null => {
  const normalizedUrl = normalizeNotifyValue(miniappUrl)
  if (!normalizedUrl) {
    return null
  }

  const withProtocol = /^https?:\/\//i.test(normalizedUrl) ? normalizedUrl : `https://${normalizedUrl}`
  try {
    const url = new URL(withProtocol)
    if (!TELEGRAM_LINK_HOSTS.has(url.hostname)) {
      return null
    }
    return url.pathname.split('/').filter(Boolean)[0] ?? null
  } catch {
    return null
  }
}

const buildStartAppUrl = (miniappUrl: string | null | undefined, payload: string): string | null => {
  const botUsername = resolveBotUsernameFromMiniappUrl(miniappUrl)
  return botUsername ? `https://t.me/${botUsername}?startapp=${payload}` : null
}

const resolveStartAppPayload = (prefix: 'opp' | 'req', id?: string | null): string | null => {
  const normalizedId = normalizeNotifyValue(id)
  return isUuid(normalizedId) ? `${prefix}_${normalizedId}` : null
}

const resolveNotifyStartPayload = (
  requestId?: string | null,
  opportunityId?: string | null,
): string | null => {
  if (normalizeNotifyValue(requestId)) {
    return resolveStartAppPayload('req', requestId)
  }
  return resolveStartAppPayload('opp', opportunityId)
}

const resolveNotifyOpenUrl = (input: NotifyOpenTarget): string | null | undefined => {
  const payload = resolveNotifyStartPayload(input.requestId, input.opportunityId)
  if (!payload) {
    return input.miniappUrl
  }
  return buildStartAppUrl(input.miniappUrl, payload) ?? input.miniappUrl
}

const buildOpenLinkBlock = (input: NotifyOpenTarget): string[] => {
  const openUrl = normalizeNotifyValue(resolveNotifyOpenUrl(input))
  return openUrl ? ['', `<a href="${escapeHtml(openUrl)}">Открыть</a>`] : []
}

const sendHtmlNotify = async (chatId: number, text: string): Promise<void> => {
  await sendTelegramMessage({
    chatId,
    text,
    parseMode: 'HTML',
  })
}

export const buildReferralRequestNotifyText = (input: ReferralRequestNotifyInput): string => {
  const lines = [
    input.repeat ? 'Повторная заявка «Хочу реф»' : 'Новая заявка «Хочу реф»',
    `Кандидат: ${escapeHtml(input.candidateDisplayName)}`,
    `Возможность: ${escapeHtml(input.opportunityTitle)}`,
  ]
  if (input.requestMessage?.trim()) {
    lines.push(`Сообщение: ${escapeHtml(input.requestMessage.trim())}`)
  }
  lines.push(...buildOpenLinkBlock(input))
  return lines.join('\n')
}

export const notifyReferrerAboutReferralRequest = async (
  input: ReferralRequestNotifyInput,
): Promise<void> => {
  try {
    const miniappUrl = input.miniappUrl ?? getHubConfig().telegram.miniappUrl
    await sendHtmlNotify(
      input.referrerTelegramId,
      buildReferralRequestNotifyText({ ...input, miniappUrl }),
    )
  } catch (error) {
    console.error('[referral-notify] failed to DM referrer', error)
  }
}

export const buildReferralStatusNotifyText = (input: ReferralStatusNotifyInput): string => {
  const lines =
    input.status === 'referred'
      ? [
          'Реферер согласился с заявкой',
          `Возможность: ${escapeHtml(input.opportunityTitle)}`,
          'Реферер свяжется с вами в Telegram.',
        ]
      : [
          'Реферер отклонил заявку',
          `Возможность: ${escapeHtml(input.opportunityTitle)}`,
          'Можно откликнуться на другую возможность в хабе.',
        ]
  if (input.referrerDisplayName?.trim()) {
    lines.push(`Реферер: ${escapeHtml(input.referrerDisplayName.trim())}`)
  }
  lines.push(...buildOpenLinkBlock(input))
  return lines.join('\n')
}

export const notifyCandidateAboutReferralStatus = async (
  input: ReferralStatusNotifyInput,
): Promise<void> => {
  try {
    const miniappUrl = input.miniappUrl ?? getHubConfig().telegram.miniappUrl
    await sendHtmlNotify(
      input.candidateTelegramId,
      buildReferralStatusNotifyText({ ...input, miniappUrl }),
    )
  } catch (error) {
    console.error('[referral-notify] failed to DM candidate about status', error)
  }
}

export const buildReferralCompletedNotifyText = (input: ReferralCompletedNotifyInput): string => {
  const feedbackLine =
    input.recipientRole === 'candidate'
      ? 'Оставьте отзыв о реферере в хабе — по нему считают репутацию.'
      : 'Оставьте отзыв о кандидате в хабе — по нему считают репутацию.'
  const lines = [
    'Заявка закрыта',
    `Возможность: ${escapeHtml(input.opportunityTitle)}`,
    `Вторая сторона: ${escapeHtml(input.counterpartName)}`,
    feedbackLine,
  ]
  lines.push(...buildOpenLinkBlock(input))
  return lines.join('\n')
}

export const notifyReferralRequestCompleted = async (
  input: ReferralCompletedNotifyInput,
): Promise<void> => {
  try {
    const miniappUrl = input.miniappUrl ?? getHubConfig().telegram.miniappUrl
    await sendHtmlNotify(
      input.telegramId,
      buildReferralCompletedNotifyText({ ...input, miniappUrl }),
    )
  } catch (error) {
    console.error('[referral-notify] failed to DM about completion', error)
  }
}
