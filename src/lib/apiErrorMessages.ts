import { ApiClientError } from './apiClient'
import { buildCvUrlHint } from './cvUrlAllowlist'

const DIRECTUS_PERMISSION_PATTERN = /permission to access (field|collection)/i
const FORBIDDEN_PATTERN = /^Forbidden$/i
const READONLY_PATTERN = /только для чтения/i
const CV_FIELD_PATTERN = /cv/i

const cvUrlPolicyMessage = (fieldLabel: string, fallback: string): string =>
  CV_FIELD_PATTERN.test(fieldLabel) ? buildCvUrlHint() : fallback

const POLICY_MESSAGE_PATTERNS: Array<{ pattern: RegExp; message: string | ((match: RegExpMatchArray) => string) }> = [
  {
    pattern: /^Role can only be changed once per day$/,
    message: 'Роль можно менять не чаще одного раза в сутки',
  },
  {
    pattern: /^You can create at most (\d+) opportunities per day$/,
    message: (match) => `Можно опубликовать не более ${match[1]} рефов в сутки`,
  },
  {
    pattern: /^You can have at most (\d+) published opportunities$/,
    message: (match) => `Можно иметь не более ${match[1]} опубликованных рефов`,
  },
  {
    pattern: /^You already published a similar opportunity within the last (\d+) days$/,
    message: (match) =>
      `Похожий реф уже был опубликован за последние ${match[1]} дней`,
  },
  {
    pattern: /^You can send at most (\d+) referral requests per day$/,
    message: (match) => `Можно отправить не более ${match[1]} заявок в сутки`,
  },
  {
    pattern: /^You can have at most (\d+) active referral requests$/,
    message: (match) => `Можно иметь не более ${match[1]} активных заявок одновременно`,
  },
  {
    pattern: /^Dictionary creation limit reached \((\d+) per day\)$/,
    message: (match) => `Лимит создания записей в словаре — ${match[1]} в сутки`,
  },
  {
    pattern: /^(.+) must be at most (\d+) characters$/,
    message: (match) => `${match[1]} — не более ${match[2]} символов`,
  },
  {
    pattern: /^At most (\d+) skills allowed$/,
    message: (match) => `Можно выбрать не более ${match[1]} навыков`,
  },
  {
    pattern: /^Experience years must be between 0 and (\d+)$/,
    message: (match) => `Опыт работы — от 0 до ${match[1]} лет`,
  },
  {
    pattern: /^(.+) must use https$/,
    message: (match) => cvUrlPolicyMessage(match[1], `${match[1]} должен начинаться с https://`),
  },
  {
    pattern: /^(.+) host is not allowed$/,
    message: (match) => cvUrlPolicyMessage(match[1], `${match[1]} должен вести на разрешённый хост`),
  },
  {
    pattern: /^(.+) must be a valid URL$/,
    message: (match) => cvUrlPolicyMessage(match[1], `${match[1]} должен быть корректной ссылкой`),
  },
  {
    pattern: /^Cannot change request status from (.+) to (.+)$/,
    message: (match) => `Нельзя сменить статус заявки с «${match[1]}» на «${match[2]}»`,
  },
  {
    pattern: /^Active request already exists$/,
    message: 'Активная заявка на этот реф уже существует',
  },
  {
    pattern: /^Create a profile before requesting a referral$/,
    message: 'Сначала заполните профиль во вкладке «Профиль»',
  },
  {
    pattern: /^Opportunity is not available$/,
    message: 'Этот реф больше недоступен',
  },
  {
    pattern: /^Cannot request referral for your own opportunity$/,
    message: 'Нельзя отправить заявку на свой реф',
  },
  {
    pattern: /^Feedback already submitted$/,
    message: 'Отзыв по этой заявке уже оставлен',
  },
  {
    pattern: /^Cannot delete opportunity with referral requests$/,
    message: 'Нельзя удалить реф, на который уже есть заявки',
  },
  {
    pattern: /^Too many requests$/,
    message: 'Слишком много запросов. Подождите минуту и попробуйте снова',
  },
]

export const localizePolicyMessage = (message: string): string | null => {
  for (const entry of POLICY_MESSAGE_PATTERNS) {
    const match = message.match(entry.pattern)
    if (!match) {
      continue
    }

    return typeof entry.message === 'function' ? entry.message(match) : entry.message
  }

  return null
}

export const mapApiErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof ApiClientError) {
    const message = error.message
    if (READONLY_PATTERN.test(message)) {
      return 'Сейчас доступен только просмотр'
    }
    if (DIRECTUS_PERMISSION_PATTERN.test(message) || FORBIDDEN_PATTERN.test(message)) {
      return 'Недостаточно прав для выполнения операции. Обратитесь к администратору.'
    }
    const localized = localizePolicyMessage(message)
    if (localized) {
      return localized
    }
    if (message && message !== 'Request failed') {
      return message
    }
  }

  if (error instanceof Error && error.message) {
    const localized = localizePolicyMessage(error.message)
    if (localized) {
      return localized
    }
    return error.message
  }

  return fallback
}
