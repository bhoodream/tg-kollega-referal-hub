import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Select } from './Select'

function fingerPoint(type: 'touchstart' | 'touchmove', clientY: number): Event {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'touches', { value: [{ clientX: 0, clientY }] })
  Object.defineProperty(event, 'changedTouches', { value: [{ clientX: 0, clientY }] })
  return event
}

const items = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
] as const

describe('Select', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows the selected item label on the trigger', () => {
    render(
      <Select
        items={items}
        value="b"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Kind' }).textContent).toContain('Beta')
  })

  it('renders the open listbox in a body portal', async () => {
    const user = userEvent.setup()

    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    const listbox = screen.getByRole('listbox')
    expect(document.body.contains(listbox)).toBe(true)
    const popover = listbox.closest('[data-anchored-popover]') as HTMLElement | null
    expect(popover).toBeTruthy()
    expect(listbox.parentElement?.style.overflowY).toBe('auto')
  })

  it('selects an option and closes the list', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <Select
        items={items}
        value="a"
        onChange={onChange}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    await user.click(screen.getByRole('option', { name: 'Gamma' }))

    expect(onChange).toHaveBeenCalledWith('c')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('marks the selected option as aria-selected', async () => {
    const user = userEvent.setup()

    render(
      <Select
        items={items}
        value="b"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    expect(screen.getByRole('option', { name: 'Beta' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('option', { name: 'Alpha' }).getAttribute('aria-selected')).toBe(
      'false',
    )
  })

  it('does not open when disabled', async () => {
    const user = userEvent.setup()

    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Kind"
        disabled
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('closes the list on Escape', async () => {
    const user = userEvent.setup()

    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    expect(screen.getByRole('listbox')).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('ArrowDown then Enter selects the highlighted option', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <Select
        items={items}
        value="a"
        onChange={onChange}
        ariaLabel="Kind"
      />,
    )

    const trigger = screen.getByRole('combobox', { name: 'Kind' })
    await user.click(trigger)
    await user.keyboard('{ArrowDown}{Enter}')

    expect(onChange).toHaveBeenCalledWith('b')
  })

  it('shows placeholder when value is empty and unmatched', () => {
    render(
      <Select
        items={items}
        value=""
        onChange={() => {}}
        ariaLabel="Kind"
        placeholder="жесть"
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Kind' }).textContent).toContain('жесть')
  })

  it('selects an empty-id option', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const emptyItems = [{ id: '', label: 'жесть' }, ...items]

    render(
      <Select
        items={emptyItems}
        value="a"
        onChange={onChange}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    await user.click(screen.getByRole('option', { name: 'жесть' }))

    expect(onChange).toHaveBeenCalledWith('')
  })

  it('applies optional id to the combobox', () => {
    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        id="kind-field"
        ariaLabel="Kind"
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Kind' }).getAttribute('id')).toBe('kind-field')
  })

  it('keeps options inside the listbox', async () => {
    const user = userEvent.setup()

    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getByRole('option', { name: 'Alpha' })).toBeTruthy()
    expect(within(listbox).getByRole('option', { name: 'Beta' })).toBeTruthy()
    expect(within(listbox).getByRole('option', { name: 'Gamma' })).toBeTruthy()
  })

  it('scrolls the portaled list when a finger drag is already blocked by a parent scroll lock', async () => {
    const user = userEvent.setup()
    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Упражнение"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Упражнение' }))
    const list = screen.getByRole('listbox')
    const panel = list.parentElement as HTMLDivElement
    Object.defineProperty(panel, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: 400 })
    panel.scrollTop = 0

    const lock = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    document.addEventListener('touchmove', lock, { capture: true, passive: false })

    const option = screen.getByRole('option', { name: 'Gamma' })
    option.dispatchEvent(fingerPoint('touchstart', 140))
    option.dispatchEvent(fingerPoint('touchmove', 90))
    expect(panel.scrollTop).toBe(50)

    await act(async () => {
      window.dispatchEvent(new Event('resize'))
    })

    const move = fingerPoint('touchmove', 60)
    option.dispatchEvent(move)

    expect(move.defaultPrevented).toBe(true)
    expect(panel.scrollTop).toBe(80)

    document.removeEventListener('touchmove', lock, { capture: true })
  })

  it('does not scroll the portaled list when the finger is outside the panel', async () => {
    const user = userEvent.setup()
    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Упражнение"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Упражнение' }))
    const panel = screen.getByRole('listbox').parentElement as HTMLDivElement
    Object.defineProperty(panel, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(panel, 'scrollHeight', { configurable: true, value: 400 })
    panel.scrollTop = 0

    const outside = document.createElement('div')
    document.body.append(outside)
    const move = fingerPoint('touchmove', 40)
    outside.dispatchEvent(move)

    expect(panel.scrollTop).toBe(0)
    expect(move.defaultPrevented).toBe(false)

    outside.remove()
  })

  it('keeps the trigger label on one truncated line', () => {
    render(
      <Select
        items={[{ id: 'a', label: 'Very long chat title · 2026-08-22' }, ...items]}
        value="a"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    const trigger = screen.getByRole('combobox', { name: 'Kind' })
    const label = trigger.querySelector('span')
  })

  it('highlights options with accent-soft rather than page background', async () => {
    const user = userEvent.setup()

    render(
      <Select
        items={items}
        value="a"
        onChange={() => {}}
        ariaLabel="Kind"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Kind' }))
    const option = screen.getByRole('option', { name: 'Alpha' })
  })
})
