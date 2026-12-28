/** Flip/viewport placement of the shared dropdown layer (AnchoredPopover) and its dropdown consumers. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnchoredPopover } from './AnchoredPopover'
import { MultiSelectAutocomplete } from './MultiSelectAutocomplete'
import { Select } from './Select'

const items = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
]

const initialInnerHeight = window.innerHeight

function PopoverHarness({ open }: { readonly open: boolean }) {
  const anchorRef = useRef<HTMLDivElement>(null)
  return (
    <div>
      <div ref={anchorRef}>Anchor</div>
      <AnchoredPopover
        open={open}
        anchorRef={anchorRef}
        matchWidth
      >
        <div data-testid="popover-panel">Panel</div>
      </AnchoredPopover>
    </div>
  )
}

function setAnchorRect(rect: Partial<DOMRect>) {
  return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    toJSON: () => ({}),
    ...rect,
  } as DOMRect)
}

function setViewportHeight(height: number) {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height })
}

function panelBounds() {
  const root = document.querySelector('[data-anchored-popover]') as HTMLElement
  const scroller = document.querySelector('[data-anchored-popover-panel]') as HTMLElement
  return {
    top: Number.parseFloat(root.style.top),
    height: Number.parseFloat(scroller.style.maxHeight),
    ...panelEdges(root, Number.parseFloat(scroller.style.maxHeight)),
    hasOffsetSpacer: root.querySelector('[data-anchored-popover-offset]') !== null,
    offsetIsLast: root.lastElementChild?.hasAttribute('data-anchored-popover-offset') ?? false,
  }
}

/** Normalized panel box edges: flipped panels anchor their bottom edge, below ones their top. */
function panelEdges(root: HTMLElement, height: number) {
  const spacer = root.querySelector('[data-anchored-popover-offset]') as HTMLElement | null
  const spacerHeight = Number.parseFloat(spacer?.style.height ?? '0')
  const top = Number.parseFloat(root.style.top)
  const bottomEdge = Number.isNaN(top)
    ? window.innerHeight - Number.parseFloat(root.style.bottom) - spacerHeight
    : top + spacerHeight + height
  return { bottomEdge, topEdge: bottomEdge - height }
}

function listboxBounds() {
  const listbox = screen.getByRole('listbox')
  const root = listbox.closest('[data-anchored-popover]') as HTMLElement
  const scroller = listbox.parentElement as HTMLElement
  const height = Number.parseFloat(scroller.style.maxHeight)
  return {
    top: Number.parseFloat(root.style.top),
    height,
    ...panelEdges(root, height),
  }
}

function pointerInside(node: Node | null, target: EventTarget | null): boolean {
  return target instanceof Node && node !== null && node.contains(target)
}

function pointerTargetInOffsetGap(): Node {
  const root = document.querySelector('[data-anchored-popover]')
  if (!root) return document.body
  return root.querySelector('[data-anchored-popover-offset]') ?? document.body
}

/** Mirrors the hover-open/hover-close logic of ArsenalItemCard (apps/pe). */
function HoverHarness() {
  const anchorRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement | null>(null)
  const [hover, setHover] = useState(false)

  return (
    <div
      data-testid="stamp-wrap"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={(event) => {
        if (pointerInside(panelRef.current, event.relatedTarget)) return
        setHover(false)
      }}
    >
      <button ref={anchorRef}>Stamp</button>
      <AnchoredPopover
        open={hover}
        anchorRef={anchorRef}
        panelRef={panelRef}
        matchWidth={false}
      >
        <div
          data-testid="menu-panel"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={(event) => {
            if (pointerInside(anchorRef.current, event.relatedTarget)) return
            setHover(false)
          }}
        >
          Menu
        </div>
      </AnchoredPopover>
    </div>
  )
}

describe('dropdown placement', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: initialInnerHeight })
  })

  describe('AnchoredPopover flip', () => {
    it('flips above the anchor when there is little room below', () => {
      // 30px below (less than the flip threshold), plenty above.
      setAnchorRect({ left: 10, right: 50, top: 690, bottom: 726, width: 40, height: 36 })

      render(<PopoverHarness open />)
      const { bottomEdge, hasOffsetSpacer, offsetIsLast } = panelBounds()

      expect(bottomEdge).toBeCloseTo(686, 0)
      expect(bottomEdge).toBeLessThanOrEqual(690)
      // The 4px gap under the flipped panel must stay inside the popover root (pointer target).
      expect(hasOffsetSpacer).toBe(true)
      expect(offsetIsLast).toBe(true)
    })

    it('opens below while there is room and keeps the offset spacer', () => {
      setAnchorRect({ left: 10, right: 50, top: 100, bottom: 136, width: 40, height: 36 })

      render(<PopoverHarness open />)
      const { top, hasOffsetSpacer } = panelBounds()

      expect(top).toBe(136)
      expect(hasOffsetSpacer).toBe(true)
    })

    it('re-evaluates placement when the viewport shrinks while open', () => {
      const measure = setAnchorRect({
        left: 10,
        right: 50,
        top: 100,
        bottom: 136,
        width: 40,
        height: 36,
      })

      render(<PopoverHarness open />)
      expect(panelBounds().top).toBe(136)

      setViewportHeight(160)
      act(() => void window.dispatchEvent(new Event('resize')))

      const { bottomEdge } = panelBounds()
      expect(measure).toHaveBeenCalled()
      expect(bottomEdge).toBeLessThanOrEqual(100)
    })
  })

  describe('AnchoredPopover viewport fit in tight space', () => {
    it('shrinks the panel below so it never runs past the viewport bottom edge', () => {
      setViewportHeight(200)
      // 50px below, 30px above: stays below and must fit those 50px exactly.
      setAnchorRect({ left: 10, right: 50, top: 42, bottom: 138, width: 40, height: 96 })

      render(<PopoverHarness open />)
      const { top, height } = panelBounds()

      expect(top).toBe(138)
      expect(top + height).toBeLessThanOrEqual(200)
    })

    it('shrinks the panel above so it covers neither the trigger nor the top edge', () => {
      setViewportHeight(200)
      // 40px below, 60px above: flips up and must fit between top edge and trigger.
      setAnchorRect({ left: 10, right: 50, top: 72, bottom: 148, width: 40, height: 76 })

      render(<PopoverHarness open />)
      const { topEdge, bottomEdge } = panelBounds()

      expect(topEdge).toBeGreaterThanOrEqual(0)
      expect(bottomEdge).toBeLessThanOrEqual(72)
    })

    it('clamps to sub-48px space below instead of running past the viewport edge', () => {
      setViewportHeight(200)
      // 30px below, 28px above: stays below and must fit those 30px, spacer included.
      setAnchorRect({ left: 10, right: 50, top: 40, bottom: 158, width: 40, height: 118 })

      render(<PopoverHarness open />)
      const { top, height, hasOffsetSpacer } = panelBounds()

      expect(top).toBe(158)
      expect(top + height + (hasOffsetSpacer ? 4 : 0)).toBeLessThanOrEqual(200)
    })

    it('never overlaps the trigger when space above is under 48px', () => {
      setViewportHeight(200)
      // 15px below, 40px above: flips up and must fit even with both sides under 48px.
      setAnchorRect({ left: 10, right: 50, top: 52, bottom: 173, width: 40, height: 121 })

      render(<PopoverHarness open />)
      const { topEdge, bottomEdge } = panelBounds()

      expect(topEdge).toBeGreaterThanOrEqual(0)
      expect(bottomEdge).toBeLessThanOrEqual(52)
    })
  })

  describe('Select', () => {
    it('flips the listbox above the trigger near the viewport bottom', async () => {
      const user = userEvent.setup()
      // 30px below the trigger: not enough for the list, plenty above.
      setAnchorRect({ left: 10, right: 250, top: 690, bottom: 726, width: 240, height: 36 })

      render(<Select {...{ items, value: 'a', onChange: () => {}, ariaLabel: 'Kind' }} />)
      await user.click(screen.getByRole('combobox', { name: 'Kind' }))

      const { bottomEdge } = listboxBounds()
      expect(bottomEdge).toBeCloseTo(686, 0)
      expect(bottomEdge).toBeLessThanOrEqual(690)
    })

    it('keeps the last option pressable near the bottom of a short viewport', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      setViewportHeight(200)
      setAnchorRect({ left: 10, right: 250, top: 142, bottom: 178, width: 240, height: 36 })

      render(<Select {...{ items, value: 'a', onChange, ariaLabel: 'Kind' }} />)
      await user.click(screen.getByRole('combobox', { name: 'Kind' }))

      const { topEdge, bottomEdge } = listboxBounds()
      expect(topEdge).toBeGreaterThanOrEqual(0)
      expect(bottomEdge).toBeLessThanOrEqual(142)

      await user.click(screen.getByRole('option', { name: 'Gamma' }))
      expect(onChange).toHaveBeenCalledWith('c')
    })
  })

  describe('MultiSelectAutocomplete', () => {
    const tagsProps = { items, value: [], onChange: () => {}, ariaLabel: 'Tags' }

    it('flips the options panel above the field near the viewport bottom', async () => {
      const user = userEvent.setup()
      // 30px below the field: not enough for the list, plenty above.
      setAnchorRect({ left: 10, right: 250, top: 690, bottom: 726, width: 240, height: 36 })

      render(<MultiSelectAutocomplete {...tagsProps} />)
      await user.click(screen.getByRole('combobox', { name: 'Tags' }))

      const { bottomEdge } = listboxBounds()
      expect(bottomEdge).toBeLessThanOrEqual(690)
    })
  })

  describe('hover continuity', () => {
    it('keeps hover while the pointer crosses the offset gap into a flipped panel', () => {
      // The menu flips above and is reachable only through the 4px gap (ArsenalItemCard geometry).
      setAnchorRect({ left: 10, right: 50, top: 690, bottom: 726, width: 40, height: 36 })

      render(<HoverHarness />)
      fireEvent.mouseEnter(screen.getByTestId('stamp-wrap'))
      expect(screen.getByTestId('menu-panel')).toBeTruthy()

      // Pointer travels from the stamp up into the menu across the gap.
      const gapTarget = pointerTargetInOffsetGap()
      fireEvent.mouseLeave(screen.getByTestId('stamp-wrap'), { relatedTarget: gapTarget })

      expect(screen.getByTestId('menu-panel')).toBeTruthy()
    })
  })
})
