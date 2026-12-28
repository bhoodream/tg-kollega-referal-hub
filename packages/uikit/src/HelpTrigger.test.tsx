import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HelpTrigger } from './HelpTrigger'

describe('HelpTrigger', () => {
  afterEach(() => {
    cleanup()
  })

  it('opens help from a labelled button', async () => {
    const onClick = vi.fn()
    render(<HelpTrigger onClick={onClick} />)

    const button = screen.getByRole('button', { name: 'Подробнее' })
    expect(button.getAttribute('title')).toBe('Подробнее')

    await userEvent.click(button)

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('uses the caller label and stays inert while disabled', async () => {
    const onClick = vi.fn()
    render(<HelpTrigger label="Как это работает" disabled onClick={onClick} />)

    const button = screen.getByRole('button', { name: 'Как это работает' })
    expect((button as HTMLButtonElement).disabled).toBe(true)

    await userEvent.click(button)

    expect(onClick).not.toHaveBeenCalled()
  })
})
