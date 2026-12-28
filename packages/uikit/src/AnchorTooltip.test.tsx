import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { AnchorTooltip } from './AnchorTooltip'

describe('AnchorTooltip', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows the hint on hover and hides it when the pointer leaves', async () => {
    render(
      <AnchorTooltip content="Сохранить день">
        <button type="button">Сохранить</button>
      </AnchorTooltip>,
    )

    expect(screen.queryByText('Сохранить день')).toBeNull()

    await userEvent.hover(screen.getByRole('button', { name: 'Сохранить' }))
    expect(screen.getByText('Сохранить день')).toBeTruthy()

    await userEvent.unhover(screen.getByRole('button', { name: 'Сохранить' }))
    expect(screen.queryByText('Сохранить день')).toBeNull()
  })

  it('shows the hint while the trigger is focused', async () => {
    render(
      <AnchorTooltip content="Сохранить день">
        <button type="button">Сохранить</button>
      </AnchorTooltip>,
    )

    await userEvent.tab()

    expect(screen.getByText('Сохранить день')).toBeTruthy()
  })
})
