const SIGNATURE_PARAM_PATTERN = /(?:^|&)signature=/

export const hasInitDataSignatureParam = (initData: string): boolean =>
  SIGNATURE_PARAM_PATTERN.test(initData)

export const ensureInitDataSignatureParam = (initData: string): string => {
  if (hasInitDataSignatureParam(initData)) {
    return initData
  }

  const hashIndex = initData.indexOf('&hash=')
  if (hashIndex === -1) {
    return initData
  }

  return `${initData.slice(0, hashIndex)}&signature=${initData.slice(hashIndex)}`
}
