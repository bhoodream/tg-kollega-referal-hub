type ImportMetaEnv = ImportMeta & { env?: Record<string, string | undefined> }

const getEnvValue = (key: string): string | undefined => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key]
  }

  const importMetaEnv = (import.meta as ImportMetaEnv).env
  if (importMetaEnv) {
    return importMetaEnv[key]
  }

  return undefined
}

export const getOptionalEnv = (key: string): string | undefined => getEnvValue(key)

export const getEnv = (key: string, defaultValue?: string): string => {
  const value = getEnvValue(key)
  if (value) {
    return value
  }

  if (defaultValue !== undefined) {
    return defaultValue
  }

  throw new Error(`Environment variable ${key} is required but not set`)
}
