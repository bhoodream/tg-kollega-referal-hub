import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './ConfirmDialog'

describe('ConfirmDialog', () => {
  it('leaves a gap between the cancel and confirm actions', () => {
    render(
      <ConfirmDialog
        open
        title="Удалить"
        message="Точно?"
        onConfirm={() => undefined}
      />,
    )

    const cancel = screen.getByRole('button', { name: 'Отмена' })
    const confirm = screen.getByRole('button', { name: 'Подтвердить' })
    expect(cancel.parentElement).toBe(confirm.parentElement)
  })

  it('stacks three labelled actions below sm and keeps one row from sm', () => {
    render(
      <ConfirmDialog
        open
        title="Сохранить как выполненное?"
        confirmLabel="Сохранить"
        secondaryLabel="Не сохранять"
        onSecondary={() => undefined}
        onConfirm={() => undefined}
      />,
    )

    const cancel = screen.getByRole('button', { name: 'Отмена' })
    const discard = screen.getByRole('button', { name: 'Не сохранять' })
    const save = screen.getByRole('button', { name: 'Сохранить' })
    const actions = cancel.parentElement

    expect(actions).toBe(discard.parentElement)
    expect(actions).toBe(save.parentElement)
    expect(Array.from(actions!.children, (node) => node.textContent)).toEqual([
      'Отмена',
      'Не сохранять',
      'Сохранить',
    ])
    expect(actions!.className).toContain('flex-col')
    expect(actions!.className).toContain('sm:flex-row')
    expect(actions!.className).toContain('w-full')
    for (const button of [cancel, discard, save]) {
      expect(button.className).toContain('w-full')
      expect(button.className).toContain('sm:w-auto')
      expect(button.className).toContain('flex-1')
      expect(button.className).toContain('whitespace-nowrap')
      expect(button.className).toContain('px-3')
      expect(button.className).not.toContain('px-4')
    }
  })

  it('keeps the current footer classes when no secondary action is passed', () => {
    render(
      <ConfirmDialog
        open
        title="Удалить"
        message="Точно?"
        onConfirm={() => undefined}
      />,
    )

    const cancel = screen.getByRole('button', { name: 'Отмена' })
    const confirm = screen.getByRole('button', { name: 'Подтвердить' })
    expect(cancel.parentElement!.className).toBe(
      'flex items-center justify-between gap-2 border-t border-border pt-3 border-t-0',
    )
    expect(cancel.className).toBe(
      'inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-border px-4 py-2 text-ink',
    )
    expect(confirm.className).toBe(
      'inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 disabled:opacity-50 bg-danger text-white',
    )
  })

  it('calls onConfirm without closing itself', () => {
    let confirmed = false
    render(
      <ConfirmDialog
        open
        title="Удалить"
        message="Точно?"
        onConfirm={() => {
          confirmed = true
        }}
        onCancel={() => undefined}
      />,
    )
    screen.getByRole('button', { name: 'Подтвердить' }).click()
    expect(confirmed).toBe(true)
    expect(screen.getByRole('heading', { name: 'Удалить' })).toBeTruthy()
  })

  it('renders caller icons next to both labels', () => {
    render(
      <ConfirmDialog
        open
        title="Сохранить"
        confirmIcon={<svg data-testid="confirm-icon" />}
        cancelIcon={<svg data-testid="cancel-icon" />}
        onConfirm={() => undefined}
      />,
    )

    expect(
      screen
        .getByRole('button', { name: 'Подтвердить' })
        .contains(screen.getByTestId('confirm-icon')),
    ).toBe(true)
    expect(
      screen.getByRole('button', { name: 'Отмена' }).contains(screen.getByTestId('cancel-icon')),
    ).toBe(true)
  })

  describe('busy', () => {
    it('shows a spinner and the busy label on the confirm button', () => {
      render(
        <ConfirmDialog
          open
          busy
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
        />,
      )

      const confirm = screen.getByRole('button', { name: 'Выполняем…' })
      expect((confirm as HTMLButtonElement).disabled).toBe(true)
      expect(confirm.getAttribute('aria-busy')).toBe('true')
      expect(confirm.querySelector('svg')).not.toBeNull()
    })

    it('lets the caller rename the busy label', () => {
      render(
        <ConfirmDialog
          open
          busy
          busyLabel="Удаляем…"
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
        />,
      )

      expect((screen.getByRole('button', { name: 'Удаляем…' }) as HTMLButtonElement).disabled).toBe(
        true,
      )
    })

    it('keeps the plain label without a spinner when idle', () => {
      render(
        <ConfirmDialog
          open
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
        />,
      )

      const confirm = screen.getByRole('button', { name: 'Подтвердить' })
      expect((confirm as HTMLButtonElement).disabled).toBe(false)
      expect(confirm.hasAttribute('aria-busy')).toBe(false)
      expect(confirm.querySelector('svg')).toBeNull()
    })
  })

  describe('dismissing', () => {
    it('cancels from the cancel button', async () => {
      let cancelled = 0
      render(
        <ConfirmDialog
          open
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
          onCancel={() => {
            cancelled += 1
          }}
        />,
      )

      await userEvent.click(screen.getByRole('button', { name: 'Отмена' }))

      expect(cancelled).toBe(1)
    })

    it('cancels on Escape when idle', async () => {
      let cancelled = 0
      render(
        <ConfirmDialog
          open
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
          onCancel={() => {
            cancelled += 1
          }}
        />,
      )

      await userEvent.keyboard('{Escape}')

      expect(cancelled).toBe(1)
    })

    it('ignores Escape while busy', async () => {
      let cancelled = 0
      render(
        <ConfirmDialog
          open
          busy
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
          onCancel={() => {
            cancelled += 1
          }}
        />,
      )

      await userEvent.keyboard('{Escape}')

      expect(cancelled).toBe(0)
    })
  })

  describe('tone', () => {
    it('paints the confirm button as danger by default', () => {
      render(
        <ConfirmDialog
          open
          title="Удалить"
          message="Точно?"
          onConfirm={() => undefined}
        />,
      )

      expect(screen.getByRole('button', { name: 'Подтвердить' }).className).toContain('bg-danger')
    })

    it('paints the confirm button with the accent tone on request', () => {
      render(
        <ConfirmDialog
          open
          tone="accent"
          title="Продолжить"
          message="Точно?"
          onConfirm={() => undefined}
        />,
      )

      expect(screen.getByRole('button', { name: 'Подтвердить' }).className).toContain('bg-accent')
    })
  })
})
