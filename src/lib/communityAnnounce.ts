import { getHubConfig } from './hubConfig'
import { isUuid } from './publicIdGeneration'
import { sendTelegramMessage } from './telegramBotApi'

export type AnnounceMemberInput = {
  memberId?: string | number | null
  displayName?: string | null
  /** null — профиль не найден (обычное имя); объект с is_anonymous !== false — fail-closed «Участник (анонимно)» */
  profile?: { is_anonymous?: boolean | null } | null
}

export type AnnounceOpportunityPublishedInput = {
  title?: string | null
  referrer: AnnounceMemberInput
  miniappUrl?: string | null
  opportunityId?: string | null
}

export type AnnounceReferralCompletedInput = AnnounceOpportunityPublishedInput & {
  candidate: AnnounceMemberInput
  requestId?: string | null
}

const ANONYMOUS_MEMBER_LABEL = 'Участник (анонимно)'
const FALLBACK_MEMBER_LABEL = 'Участник'
const FALLBACK_TITLE = 'Возможность'

// Нормализация значения поста: переводы строк вместе с окружающими пробелами → один пробел, затем trim.
const normalizeAnnounceValue = (value?: string | null): string =>
  (value ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim()

const hasMemberId = (member: AnnounceMemberInput): boolean =>
  member.memberId !== undefined && member.memberId !== null && member.memberId !== ''

export const resolveAnnounceDisplayName = (member: AnnounceMemberInput): string => {
  if (!hasMemberId(member)) {
    return FALLBACK_MEMBER_LABEL
  }
  // fail-closed: анонимность сильнее имени, неопределённое поле считается анонимным.
  if (member.profile && member.profile.is_anonymous !== false) {
    return ANONYMOUS_MEMBER_LABEL
  }
  return normalizeAnnounceValue(member.displayName) || FALLBACK_MEMBER_LABEL
}

export const resolveAnnounceTitle = (title?: string | null): string =>
  normalizeAnnounceValue(title) || FALLBACK_TITLE

const TELEGRAM_LINK_HOSTS = new Set(['t.me', 'telegram.me'])

const resolveBotUsernameFromMiniappUrl = (miniappUrl?: string | null): string | null => {
  const normalizedUrl = normalizeAnnounceValue(miniappUrl)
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
  const normalizedId = normalizeAnnounceValue(id)
  return isUuid(normalizedId) ? `${prefix}_${normalizedId}` : null
}

const resolveAnnounceOpenUrl = (
  miniappUrl: string | null | undefined,
  payload: string | null,
): string | null | undefined => {
  if (!payload) {
    return miniappUrl
  }
  return buildStartAppUrl(miniappUrl, payload) ?? miniappUrl
}

const buildLinkBlock = (miniappUrl?: string | null): string[] => {
  const normalizedUrl = normalizeAnnounceValue(miniappUrl)
  return normalizedUrl ? ['', `Открыть: ${normalizedUrl}`] : []
}

export const buildOpportunityPublishedAnnounceText = (
  input: AnnounceOpportunityPublishedInput,
): string =>
  [
    'В хабе новая возможность',
    `Возможность: ${resolveAnnounceTitle(input.title)}`,
    `Реферер: ${resolveAnnounceDisplayName(input.referrer)}`,
    ...buildLinkBlock(
      resolveAnnounceOpenUrl(input.miniappUrl, resolveStartAppPayload('opp', input.opportunityId)),
    ),
  ].join('\n')

export const buildReferralCompletedAnnounceText = (
  input: AnnounceReferralCompletedInput,
): string =>
  [
    'Пара состоялась',
    `Возможность: ${resolveAnnounceTitle(input.title)}`,
    `Реферер: ${resolveAnnounceDisplayName(input.referrer)}`,
    `Кандидат: ${resolveAnnounceDisplayName(input.candidate)}`,
    ...buildLinkBlock(
      resolveAnnounceOpenUrl(input.miniappUrl, resolveStartAppPayload('req', input.requestId)),
    ),
  ].join('\n')

const withMiniappUrl = <T extends AnnounceOpportunityPublishedInput>(
  input: T,
): T & { miniappUrl: string } => ({
  ...input,
  miniappUrl: input.miniappUrl ?? getHubConfig().telegram.miniappUrl,
})

// Вся подготовка и отправка под одним try/catch: анонс не бросает наружу, ошибки логируются.
const sendAnnounce = async (event: string, buildText: () => string): Promise<void> => {
  try {
    const config = getHubConfig()
    if (config.features.announcements === false) {
      return
    }
    await sendTelegramMessage({ chatId: config.telegram.chatId, text: buildText() })
  } catch (error) {
    console.error(`[hub-announce] ${event} failed`, error)
  }
}

export const announceOpportunityPublished = async (
  input: AnnounceOpportunityPublishedInput,
): Promise<void> =>
  sendAnnounce('opportunity-published', () =>
    buildOpportunityPublishedAnnounceText(withMiniappUrl(input)),
  )

export const announceReferralCompleted = async (
  input: AnnounceReferralCompletedInput,
): Promise<void> =>
  sendAnnounce('referral-completed', () => buildReferralCompletedAnnounceText(withMiniappUrl(input)))
