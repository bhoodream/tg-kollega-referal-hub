import { PolicyViolationError } from './hubPolicies'

/** Hub is always writable after removal of temporary readonly/demo app modes. */
export const isHubReadonly = (): boolean => false

export const assertHubWritable = (): void => {
  if (isHubReadonly()) {
    throw new PolicyViolationError('Приложение работает в режиме только для чтения')
  }
}
