import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnchoredPopover } from './AnchoredPopover'
import { MODAL_Z_POPOVER } from './modalLayer'

function Harness({ open }: { readonly open: boolean }) {
  const anchorRef = useRef<HTMLButtonElement>(null)
  return (
    <div>
      <button
        ref={anchorRef}
        type="button"
      >
        Anchor
      </button>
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

describe('AnchoredPopover', () => {
  afterEach(() => {
    cleanup()
  })

  it('does not render when closed', () => {
    render(<Harness open={false} />)
    expect(screen.queryByTestId('popover-panel')).toBeNull()
  })

  it('portals the panel to document.body with fixed positioning', () => {
    render(<Harness open />)
    const panel = screen.getByTestId('popover-panel')
    expect(panel).toBeTruthy()
    expect(document.body.contains(panel)).toBe(true)
    const root = document.querySelector('[data-anchored-popover]') as HTMLElement
    const scroller = document.querySelector('[data-anchored-popover-panel]') as HTMLElement
    expect(root.style.position).toBe('fixed')
    expect(root.style.width).not.toBe('')
    expect(root.style.pointerEvents).toBe('auto')
    expect(scroller.style.overflowY).toBe('auto')
    expect(scroller.style.maxHeight).not.toBe('')
  })

  describe('stacking', () => {
    function StackingHarness({
      insideDialog,
      zIndex,
    }: {
      readonly insideDialog: boolean
      readonly zIndex?: number
    }) {
      const anchorRef = useRef<HTMLButtonElement>(null)
      const anchor = (
        <button
          ref={anchorRef}
          type="button"
        >
          Anchor
        </button>
      )
      return (
        <div>
          {insideDialog ? <div data-app-dialog-id="dialog-1">{anchor}</div> : anchor}
          <AnchoredPopover
            open
            anchorRef={anchorRef}
            zIndex={zIndex}
          >
            <div data-testid="popover-panel">Panel</div>
          </AnchoredPopover>
        </div>
      )
    }

    function panelWrapper(): HTMLElement {
      return document.querySelector('[data-anchored-popover]') as HTMLElement
    }

    it('stays at the default layer outside a dialog', () => {
      render(<StackingHarness insideDialog={false} />)
      expect(panelWrapper().style.zIndex).toBe('90')
    })

    it('rises above the dialog layers when the anchor sits inside an AppDialog', () => {
      render(<StackingHarness insideDialog />)
      expect(panelWrapper().style.zIndex).toBe(String(MODAL_Z_POPOVER))
    })

    it('lets an explicit zIndex win inside a dialog', () => {
      render(
        <StackingHarness
          insideDialog
          zIndex={140}
        />,
      )
      expect(panelWrapper().style.zIndex).toBe('140')
    })
  })

  it('keeps wheel scroll on the portaled panel when document RemoveScroll blocks it', () => {
    function ScrollHarness() {
      const anchorRef = useRef<HTMLButtonElement>(null)
      return (
        <div>
          <button
            ref={anchorRef}
            type="button"
          >
            Anchor
          </button>
          <AnchoredPopover
            open
            anchorRef={anchorRef}
            matchWidth
            maxHeightPx={120}
          >
            <div style={{ height: 400 }}>Tall content</div>
          </AnchoredPopover>
        </div>
      )
    }

    render(<ScrollHarness />)
    const panel = document.querySelector('[data-anchored-popover-panel]') as HTMLDivElement
    expect(panel).toBeTruthy()

    Object.defineProperty(panel, 'clientHeight', { configurable: true, value: 120 })
    Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: 400 })
    panel.scrollTop = 0

    const blocked = vi.fn((event: Event) => {
      event.preventDefault()
    })
    document.addEventListener('wheel', blocked)

    const event = new WheelEvent('wheel', { deltaY: 60, bubbles: true, cancelable: true })
    panel.dispatchEvent(event)

    expect(panel.scrollTop).toBe(60)
    expect(blocked).not.toHaveBeenCalled()

    document.removeEventListener('wheel', blocked)
  })

  it('does not reposition when the portaled scroller itself scrolls', () => {
    const rect = {
      x: 10,
      y: 40,
      left: 10,
      top: 40,
      right: 50,
      bottom: 80,
      width: 40,
      height: 40,
      toJSON() {
        return {}
      },
    } as DOMRect
    const measure = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect)

    function ScrollHarness() {
      const anchorRef = useRef<HTMLButtonElement>(null)
      return (
        <div>
          <button
            ref={anchorRef}
            type="button"
          >
            Anchor
          </button>
          <AnchoredPopover
            open
            anchorRef={anchorRef}
            matchWidth={false}
          >
            <div data-testid="popover-panel">Panel</div>
          </AnchoredPopover>
        </div>
      )
    }

    render(<ScrollHarness />)
    const scroller = document.querySelector('[data-anchored-popover-panel]') as HTMLDivElement
    const measuresAfterOpen = measure.mock.calls.length

    scroller.dispatchEvent(new Event('scroll'))

    expect(measure.mock.calls.length).toBe(measuresAfterOpen)

    document.documentElement.dispatchEvent(new Event('scroll'))
    expect(measure.mock.calls.length).toBeGreaterThan(measuresAfterOpen)
    measure.mockRestore()
  })

  it('toggles with open state', async () => {
    const user = userEvent.setup()

    function Toggle() {
      const anchorRef = useRef<HTMLButtonElement>(null)
      const [open, setOpen] = useState(true)
      return (
        <div>
          <button
            ref={anchorRef}
            type="button"
            onClick={() => setOpen(false)}
          >
            Anchor
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          <AnchoredPopover
            open={open}
            anchorRef={anchorRef}
          >
            <div data-testid="popover-panel">Panel</div>
          </AnchoredPopover>
        </div>
      )
    }

    render(<Toggle />)
    expect(screen.getByTestId('popover-panel')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByTestId('popover-panel')).toBeNull()
  })

  it('keeps the default 4px offset inside the pointer target', () => {
    const rect = {
      x: 10,
      y: 40,
      left: 10,
      top: 40,
      right: 50,
      bottom: 80,
      width: 40,
      height: 40,
      toJSON() {
        return {}
      },
    } as DOMRect
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect)

    function OffsetHarness() {
      const anchorRef = useRef<HTMLButtonElement>(null)
      return (
        <div>
          <button
            ref={anchorRef}
            type="button"
          >
            Anchor
          </button>
          <AnchoredPopover
            open
            anchorRef={anchorRef}
            matchWidth={false}
            className="panel-chrome"
          >
            <div data-testid="popover-panel">Panel</div>
          </AnchoredPopover>
        </div>
      )
    }

    render(<OffsetHarness />)
    const root = document.querySelector('[data-anchored-popover]') as HTMLElement
    const offset = root.querySelector('[data-anchored-popover-offset]') as HTMLElement
    const chrome = root.querySelector('.panel-chrome') as HTMLElement
    expect(root.style.top).toBe('80px')
    expect(offset.style.height).toBe('4px')
    expect(root.contains(offset)).toBe(true)
    expect(chrome.contains(screen.getByTestId('popover-panel'))).toBe(true)
    expect(chrome.contains(offset)).toBe(false)
    vi.restoreAllMocks()
  })
})
