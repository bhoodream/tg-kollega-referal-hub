/**
 * DB relation columns use integer PKs; UI and URL params use strings.
 * Always compare relation ids via the helpers from this module.
 */
export type RelationId = string

export type RelationRef<T extends { id: RelationId }> = RelationId | T

type RelationValue = string | number | { id: string | number } | null | undefined

export const toRelationId = (value: string | number): RelationId => String(value)

export const resolveRelationId = (value: RelationValue): RelationId | null => {
  if (value == null) {
    return null
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return toRelationId(value)
  }
  return toRelationId(value.id)
}

export const sameRelationId = (left: RelationValue, right: RelationValue): boolean => {
  const leftId = resolveRelationId(left)
  const rightId = resolveRelationId(right)
  return leftId !== null && rightId !== null && leftId === rightId
}

export const relationIdSet = (values: Iterable<RelationValue>): Set<RelationId> => {
  const ids = new Set<RelationId>()
  for (const value of values) {
    const id = resolveRelationId(value)
    if (id !== null) {
      ids.add(id)
    }
  }
  return ids
}

export const hasRelationId = (values: Iterable<RelationValue>, target: RelationValue): boolean => {
  const targetId = resolveRelationId(target)
  if (targetId === null) {
    return false
  }
  return relationIdSet(values).has(targetId)
}
