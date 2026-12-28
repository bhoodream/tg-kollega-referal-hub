export const DEFAULT_ALLOWED_CV_HOSTS = [
  'hh.ru',
  'linkedin.com',
  'habr.com',
  'superjob.ru',
  'github.com',
  'gitlab.com',
  'drive.google.com',
  'docs.google.com',
  'dropbox.com',
  'notion.so',
  'notion.site',
  'disk.yandex.ru',
  'rabota.ru',
  'zarplata.ru',
  'getmatch.ru',
] as const

const normalizeHost = (value: string): string => value.trim().toLowerCase().replace(/\.$/, '')

export const parseAllowedCvHosts = (raw: string | undefined): string[] => {
  const parsed = (raw ?? '')
    .split(',')
    .map(normalizeHost)
    .filter(Boolean)

  if (parsed.length === 0) {
    return [...DEFAULT_ALLOWED_CV_HOSTS]
  }

  return parsed
}

const hostnameMatchesAllowlist = (hostname: string, allowedHosts: readonly string[]): boolean => {
  const host = normalizeHost(hostname)
  return allowedHosts.some((allowed) => {
    const normalized = normalizeHost(allowed)
    return host === normalized || host.endsWith(`.${normalized}`)
  })
}

export const isAllowedCvUrl = (value: string, allowedHosts: readonly string[]): boolean => {
  try {
    const parsed = new URL(value.trim())
    if (parsed.protocol !== 'https:') {
      return false
    }
    if (parsed.username || parsed.password) {
      return false
    }
    return hostnameMatchesAllowlist(parsed.hostname, allowedHosts)
  } catch {
    return false
  }
}

export const readOpenableCvUrl = (
  value: string | null | undefined,
  allowedHosts: readonly string[],
): string | null => {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) {
    return null
  }
  return isAllowedCvUrl(trimmed, allowedHosts) ? trimmed : null
}

export const readConfiguredCvHosts = (
  hosts: readonly string[] | undefined,
): readonly string[] => (hosts && hosts.length > 0 ? hosts : DEFAULT_ALLOWED_CV_HOSTS)

export const buildCvUrlHint = (): string =>
  `Ссылка на резюме должна начинаться с https:// и вести на один из разрешённых хостов: ${DEFAULT_ALLOWED_CV_HOSTS.join(', ')} (или хост из списка, настроенного администратором)`
