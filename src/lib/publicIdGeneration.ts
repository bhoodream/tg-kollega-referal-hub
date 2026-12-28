const UUID_TEXT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (value: string): boolean => UUID_TEXT.test(value)

export const createPublicId = (): string => crypto.randomUUID()

export const withPublicIdOnCreate = <T extends Record<string, unknown>>(
  payload: T,
): T & { public_id: string } => ({
  ...payload,
  public_id: createPublicId(),
})
