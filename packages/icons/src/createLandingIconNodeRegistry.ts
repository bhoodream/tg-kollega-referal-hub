import type { LucideIconNode } from './lucideIconNode'

export function createLandingIconNodeRegistry<T extends string>(
  nodes: Record<T, LucideIconNode>,
): (name: T) => LucideIconNode {
  return (name) => nodes[name]
}
