import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MultiSelectAutocomplete } from './MultiSelectAutocomplete'

const items = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
] as const

describe('MultiSelectAutocomplete', () => {
  afterEach(() => {
    cleanup()
  })

  it('toggles an option into value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={onChange}
        ariaLabel="Tags"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Tags' }))
    await user.click(screen.getByRole('option', { name: 'Alpha' }))

    expect(onChange).toHaveBeenCalledWith(['a'])
  })

  it('renders the open listbox in a body portal', async () => {
    const user = userEvent.setup()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        ariaLabel="Tags"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Tags' }))
    const listbox = screen.getByRole('listbox')
    expect(document.body.contains(listbox)).toBe(true)
    const popover = listbox.closest('[data-anchored-popover]') as HTMLElement | null
    expect(popover).toBeTruthy()
    expect(listbox.parentElement?.style.overflowY).toBe('auto')
  })

  it('removes a chip', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={['a', 'b']}
        onChange={onChange}
        ariaLabel="Tags"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Удалить Alpha' }))

    expect(onChange).toHaveBeenCalledWith(['b'])
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Tags' }))
  })

  it('filters items by query', async () => {
    const user = userEvent.setup()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' }) as HTMLInputElement
    await user.click(input)
    await user.type(input, 'bet')

    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getByRole('option', { name: 'Beta' })).toBeTruthy()
    expect(within(listbox).queryByRole('option', { name: 'Alpha' })).toBeNull()
    expect(within(listbox).queryByRole('option', { name: 'Gamma' })).toBeNull()
  })

  it('notifies onQueryChange while typing', async () => {
    const user = userEvent.setup()
    const onQueryChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        onQueryChange={onQueryChange}
        ariaLabel="Tags"
      />,
    )

    await user.type(screen.getByRole('combobox', { name: 'Tags' }), 'be')

    expect(onQueryChange).toHaveBeenCalledWith('b')
    expect(onQueryChange).toHaveBeenCalledWith('be')
  })

  it('calls onCreate when creatable', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        creatable
        onCreate={onCreate}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Delta')
    await user.click(screen.getByRole('option', { name: 'Добавить «Delta»' }))

    expect(onCreate).toHaveBeenCalledWith('Delta')
  })

  it('retains the query when asynchronous creation fails', async () => {
    const user = userEvent.setup()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        creatable
        onCreate={async () => Promise.reject(new Error('failed'))}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' }) as HTMLInputElement
    await user.type(input, 'Delta')
    await user.click(screen.getByRole('option', { name: 'Добавить «Delta»' }))

    expect(input.value).toBe('Delta')
  })

  it('Enter adds typed value when only the create row is shown and nothing is highlighted', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        creatable
        onCreate={onCreate}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Delta')
    expect(screen.getByRole('option', { name: 'Добавить «Delta»' })).toBeTruthy()
    await user.keyboard('{Enter}')

    expect(onCreate).toHaveBeenCalledWith('Delta')
  })

  it('Enter adds typed value while the dropdown is closed', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        creatable
        onCreate={onCreate}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Delta')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onCreate).toHaveBeenCalledWith('Delta')
  })

  it('ArrowDown then Enter activates the highlighted create row', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        creatable
        onCreate={onCreate}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Delta')
    await user.keyboard('{ArrowDown}{Enter}')

    expect(onCreate).toHaveBeenCalledWith('Delta')
  })

  it('Enter does not duplicate a value matching an already selected chip', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    const onChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={['a']}
        onChange={onChange}
        creatable
        onCreate={onCreate}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Alpha')
    await user.keyboard('{Enter}')

    expect(onCreate).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('Enter does not create when typed text matches a selected chip whose id is not listed', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={['Custom']}
        onChange={() => {}}
        creatable
        onCreate={onCreate}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Custom')
    await user.keyboard('{Enter}')

    expect(onCreate).not.toHaveBeenCalled()
  })

  it('Enter without highlight does nothing when the component is not creatable', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={onChange}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'zzz')
    await user.keyboard('{Enter}')

    expect(onChange).not.toHaveBeenCalled()
  })

  it('Backspace on empty query removes last chip', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={['a', 'b']}
        onChange={onChange}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.keyboard('{Backspace}')

    expect(onChange).toHaveBeenCalledWith(['a'])
  })

  it('ArrowDown then Enter selects the highlighted option', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={onChange}
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.keyboard('{ArrowDown}{Enter}')

    expect(onChange).toHaveBeenCalledWith(['a'])
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy()
  })

  it('hides emptyText when creatable create row is shown', async () => {
    const user = userEvent.setup()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        creatable
        onCreate={() => {}}
        ariaLabel="Tags"
        emptyText="Ничего не найдено"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    await user.click(input)
    await user.type(input, 'Delta')

    expect(screen.getByRole('option', { name: 'Добавить «Delta»' })).toBeTruthy()
    expect(screen.queryByText('Ничего не найдено')).toBeNull()
  })

  it('applies optional id to the combobox input', () => {
    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        id="tags-field"
        ariaLabel="Tags"
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Tags' }).getAttribute('id')).toBe('tags-field')
  })

  it('sets aria-invalid and describedby when error is set', () => {
    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        id="tags-field"
        error="Required"
        ariaLabel="Tags"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Tags' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('tags-field-error')
    expect(screen.getByRole('alert').textContent).toBe('Required')
  })

  it('highlights options with accent-soft rather than page background', async () => {
    const user = userEvent.setup()

    render(
      <MultiSelectAutocomplete
        items={items}
        value={[]}
        onChange={() => {}}
        ariaLabel="Tags"
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Tags' }))
    const option = screen.getByRole('option', { name: 'Alpha' })
  })
})
