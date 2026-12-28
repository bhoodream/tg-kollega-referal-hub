import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HubConfigContext } from '../context/HubConfigContext'
import { APP_INPUT_CLASS } from '../lib/appUiTokens'
import {
  getDefaultHubPublicPolicies,
  getDefaultSupportPublicConfig,
  type HubPublicConfig,
} from '../lib/hubConfig'
import { MultiDictionarySelect } from './MultiDictionarySelect'

const searchHistory: string[] = []

vi.mock('../hooks/useDictionaryOptions', () => ({
  useDictionaryOptions: ({ search }: { search: string }) => {
    searchHistory.push(search)
    return {
      items: [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ],
      isLoading: false,
      createItem: vi.fn(),
      isDebouncing: false,
    }
  },
}))

const hubConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
}

const renderSelect = (ui: ReactNode) =>
  render(<HubConfigContext.Provider value={hubConfig}>{ui}</HubConfigContext.Provider>)

describe('MultiDictionarySelect', () => {
  afterEach(() => {
    cleanup()
    searchHistory.length = 0
  })

  it('toggles dictionary options through MultiSelectAutocomplete', () => {
    const onChange = vi.fn()

    renderSelect(
      <MultiDictionarySelect type="skills" label="Скиллы" value={[]} onChange={onChange} />,
    )

    fireEvent.focus(screen.getByRole('combobox', { name: 'Скиллы' }))
    fireEvent.click(screen.getByRole('option', { name: 'Alpha' }))

    expect(onChange).toHaveBeenCalledWith(['a'])
  })

  it('keeps dictionary search when typing a query and clicking an option', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    renderSelect(
      <MultiDictionarySelect type="skills" label="Скиллы" value={[]} onChange={onChange} />,
    )

    const input = screen.getByRole('combobox', { name: 'Скиллы' })
    await user.type(input, 'Be')
    await user.click(screen.getByRole('option', { name: 'Beta' }))

    expect(onChange).toHaveBeenCalledWith(['b'])
    expect(searchHistory.at(-1)).toBe('Be')
  })

  it('forwards ref to the combobox input', () => {
    const ref = createRef<HTMLInputElement>()

    renderSelect(
      <MultiDictionarySelect
        ref={ref}
        type="skills"
        label="Скиллы"
        value={[]}
        onChange={() => {}}
      />,
    )

    expect(ref.current).toBe(screen.getByRole('combobox', { name: 'Скиллы' }))
  })

  it('keeps app input chrome class on the field', () => {
    const { container } = renderSelect(
      <MultiDictionarySelect type="skills" label="Скиллы" value={[]} onChange={() => {}} />,
    )

    expect(container.querySelector(`.${APP_INPUT_CLASS}`)).not.toBeNull()
  })

  it('passes id and error a11y through to the combobox', () => {
    renderSelect(
      <MultiDictionarySelect
        type="skills"
        label="Скиллы"
        value={[]}
        onChange={() => {}}
        id="skill-ids"
        error="Выберите скиллы"
      />,
    )

    const input = screen.getByRole('combobox', { name: 'Скиллы' })
    expect(input).toHaveAttribute('id', 'skill-ids')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'skill-ids-error')
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent('Выберите скиллы')
  })
})
