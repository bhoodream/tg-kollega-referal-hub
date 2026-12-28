import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AppDialog,
  AppDialogContent,
  AppDialogDescription,
  AppDialogTitle,
  type AppDialogContentProps,
} from './AppDialog'

function renderDialog(props: Partial<AppDialogContentProps> = {}, onOpenChange = () => undefined) {
  return render(
    <AppDialog open onOpenChange={onOpenChange}>
      <AppDialogContent {...props}>
        <AppDialogTitle>Заголовок</AppDialogTitle>
        {props.children}
      </AppDialogContent>
    </AppDialog>,
  )
}

describe('AppDialog', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  describe('description', () => {
    it('links a visible AppDialogDescription to the dialog', () => {
      renderDialog({ children: <AppDialogDescription>Видимое описание</AppDialogDescription> })

      const dialog = screen.getByRole('dialog')
      const description = screen.getByText('Видимое описание')
      expect(dialog.getAttribute('aria-describedby')).toBe(description.id)
    })

    it('links the hidden accessibilityDescription to the dialog', () => {
      renderDialog({ accessibilityDescription: 'Скрытое описание' })

      const dialog = screen.getByRole('dialog')
      const description = screen.getByText('Скрытое описание')
      expect(dialog.getAttribute('aria-describedby')).toBe(description.id)
    })

    it('keeps an explicit aria-describedby from the caller', () => {
      renderDialog({ 'aria-describedby': 'custom-description' })

      expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBe('custom-description')
    })

    it('drops the link, and Radix warning, when the dialog has no description', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      renderDialog()

      expect(screen.getByRole('dialog').hasAttribute('aria-describedby')).toBe(false)
      expect(warn).not.toHaveBeenCalled()
    })
  })

  describe('dismissible', () => {
    it('closes on Escape by default', async () => {
      const onOpenChange = vi.fn()
      renderDialog({}, onOpenChange)

      await userEvent.keyboard('{Escape}')

      expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it('ignores Escape while this dialog owns an open anchored popover', async () => {
      const onOpenChange = vi.fn()
      renderDialog({}, onOpenChange)
      const ownerId = screen.getByRole('dialog').getAttribute('data-app-dialog-id')
      const popover = document.createElement('div')
      popover.setAttribute('data-anchored-popover', '')
      popover.dataset.anchoredPopoverOwner = ownerId ?? ''
      document.body.append(popover)

      await userEvent.keyboard('{Escape}')

      expect(onOpenChange).not.toHaveBeenCalled()
      popover.remove()
    })

    it('ignores Escape when dismissible is false', async () => {
      const onOpenChange = vi.fn()
      renderDialog({ dismissible: false }, onOpenChange)

      await userEvent.keyboard('{Escape}')

      expect(onOpenChange).not.toHaveBeenCalled()
    })
  })
})
