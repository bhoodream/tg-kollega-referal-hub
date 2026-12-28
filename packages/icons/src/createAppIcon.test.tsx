import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Search, X } from 'lucide-react'
import { createAppIcon } from './createAppIcon'

const REGISTRY = { Search, X } as const

describe('createAppIcon', () => {
  const AppIcon = createAppIcon(REGISTRY)

  it('maps every registry entry to a lucide component', () => {
    for (const name of Object.keys(REGISTRY) as Array<keyof typeof REGISTRY>) {
      expect(() => render(<AppIcon name={name} />)).not.toThrow()
    }
  })

  it('draws a 40px icon for the 2xl size', () => {
    const { container } = render(<AppIcon name="Search" size="2xl" />)
    const svg = container.querySelector('svg')

    expect(svg?.getAttribute('class')).toContain('w-10')
    expect(svg?.getAttribute('class')).toContain('h-10')
  })

  it('keeps an off-scale pixel size instead of snapping it to the nearest token', () => {
    const { container } = render(<AppIcon name="Search" size={14} strokeWidth={2.25} />)
    const svg = container.querySelector('svg')

    expect(svg?.getAttribute('width')).toBe('14')
    expect(svg?.getAttribute('height')).toBe('14')
    expect(svg?.getAttribute('stroke-width')).toBe('2.25')
    expect(svg?.getAttribute('class') ?? '').not.toMatch(/\bw-\d/)
  })

  it('strokes with width 2 unless the caller overrides it', () => {
    const { container: plain } = render(<AppIcon name="Search" />)
    const { container: thin } = render(<AppIcon name="Search" strokeWidth={1.75} />)

    expect(plain.querySelector('svg')?.getAttribute('stroke-width')).toBe('2')
    expect(thin.querySelector('svg')?.getAttribute('stroke-width')).toBe('1.75')
  })
})
