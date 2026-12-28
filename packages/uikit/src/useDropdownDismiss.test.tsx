import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDropdownDismiss } from './useDropdownDismiss'

type HarnessProps = {
  isOpen: boolean
  onClose: () => void
}

function DropdownHarness({ isOpen, onClose }: HarnessProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useDropdownDismiss({
    isOpen,
    onClose,
    rootRef,
    triggerRef,
    panelRef,
  })

  return (
    <>
      <div ref={rootRef}>
        <button ref={triggerRef} type="button">
          Trigger
        </button>
        {isOpen ? (
          <div ref={panelRef} role="listbox">
            Panel
          </div>
        ) : null}
      </div>
      <button type="button" data-testid="outside">
        Outside
      </button>
    </>
  )
}

describe('useDropdownDismiss', () => {
  afterEach(() => {
    cleanup()
  })

  it('calls onClose when Escape is pressed while open', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('prevents Escape default while open so dialogs stay open', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    document.dispatchEvent(event)

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('stops later document capture Escape handlers while open', () => {
    const onClose = vi.fn()
    const laterHandler = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)
    document.addEventListener('keydown', laterHandler, true)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(laterHandler).not.toHaveBeenCalled()

    document.removeEventListener('keydown', laterHandler, true)
  })

  it('does not call onClose on Escape while closed', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen={false} onClose={onClose} />)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('returns focus to the trigger when Escape closes an open dropdown', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    const panel = screen.getByRole('listbox')
    panel.focus()
    expect(document.activeElement).toBe(panel)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Trigger' }))
  })

  it('returns focus to the trigger when Escape is pressed with focus outside the dropdown', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    screen.getByTestId('outside').focus()
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Trigger' }))
  })

  it('does not move focus on Escape while closed', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen={false} onClose={onClose} />)

    const outside = screen.getByTestId('outside')
    outside.focus()
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(outside)
  })

  it('keeps focus on the trigger when it is already there', () => {
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    const trigger = screen.getByRole('button', { name: 'Trigger' })
    trigger.focus()
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(trigger)
  })

  it('does not call onClose on mousedown outside the root', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    await user.click(screen.getByTestId('outside'))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not call onClose on mousedown while closed', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DropdownHarness isOpen={false} onClose={onClose} />)

    await user.click(screen.getByTestId('outside'))

    expect(onClose).not.toHaveBeenCalled()
  })

  it('does not call onClose on mousedown on the trigger or panel', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DropdownHarness isOpen onClose={onClose} />)

    await user.click(screen.getByRole('button', { name: 'Trigger' }))
    expect(onClose).not.toHaveBeenCalled()

    await user.click(screen.getByRole('listbox'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('does not call onClose when the panel is portaled outside the root', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    function PortaledHarness() {
      const rootRef = useRef<HTMLDivElement>(null)
      const triggerRef = useRef<HTMLButtonElement>(null)
      const panelRef = useRef<HTMLDivElement>(null)

      useDropdownDismiss({
        isOpen: true,
        onClose,
        rootRef,
        triggerRef,
        panelRef,
      })

      return (
        <>
          <div ref={rootRef}>
            <button ref={triggerRef} type="button">
              Trigger
            </button>
          </div>
          <div ref={panelRef} role="listbox">
            Portaled panel
          </div>
          <button type="button" data-testid="outside">
            Outside
          </button>
        </>
      )
    }

    render(<PortaledHarness />)

    await user.click(screen.getByRole('listbox'))
    expect(onClose).not.toHaveBeenCalled()

    await user.click(screen.getByTestId('outside'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
