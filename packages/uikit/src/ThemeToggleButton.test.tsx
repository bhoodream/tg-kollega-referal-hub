import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ThemeToggleButton } from './ThemeToggleButton'

describe('ThemeToggleButton', () => {
  it('stays busy until the theme is ready', () => {
    render(<ThemeToggleButton ready={false} isDark={false} label="Переключить тему" onToggle={() => undefined} />)
    expect(screen.getByRole('button', { name: 'Тема оформления' }).getAttribute('aria-busy')).toBe('true')
  })

  it('toggles the pressed theme', () => {
    const onToggle = vi.fn()
    render(
      <ThemeToggleButton ready isDark label="Переключить тему" title="Тёмная тема" onToggle={onToggle}>
        moon
      </ThemeToggleButton>,
    )
    const button = screen.getByRole('button', { name: 'Переключить тему' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
    button.click()
    expect(onToggle).toHaveBeenCalledOnce()
  })
})
