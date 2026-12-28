import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HelpDialog } from './HelpDialog'

describe('HelpDialog', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows the title and the help body', () => {
    render(
      <HelpDialog open title="Синхронизация" onOpenChange={() => undefined}>
        <p>Копия хранится на сервере.</p>
      </HelpDialog>,
    )

    expect(screen.getByRole('dialog', { name: 'Синхронизация' })).toBeTruthy()
    const body = screen.getByText('Копия хранится на сервере.')
  })

  it('closes from the dialog close control', async () => {
    const onOpenChange = vi.fn()
    render(
      <HelpDialog open title="Синхронизация" onOpenChange={onOpenChange}>
        <p>Текст</p>
      </HelpDialog>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Закрыть' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
