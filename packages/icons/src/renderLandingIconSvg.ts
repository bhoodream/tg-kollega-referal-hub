import type { LucideIconNode } from './lucideIconNode'

export type LandingIconSvgTag = 'path' | 'circle' | 'line' | 'rect' | 'polyline'

export function renderLandingIconSvgElement(
  tag: string,
  attrs: Record<string, string>,
): { tag: LandingIconSvgTag; attrs: Record<string, string> } | null {
  if (tag === 'path') return { tag: 'path', attrs }
  if (tag === 'circle') return { tag: 'circle', attrs }
  if (tag === 'line') return { tag: 'line', attrs }
  if (tag === 'rect') return { tag: 'rect', attrs }
  if (tag === 'polyline') return { tag: 'polyline', attrs }
  return null
}

export function getLandingIconNodeElements(node: LucideIconNode) {
  return node
    .map(([tag, attrs]) => renderLandingIconSvgElement(tag, attrs))
    .filter((element): element is NonNullable<typeof element> => element !== null)
}
