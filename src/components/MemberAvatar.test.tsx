import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemberAvatar } from './MemberAvatar'

describe('MemberAvatar', () => {
  it('renders user icon when photo is missing', () => {
    const { container } = render(<MemberAvatar />)
    expect(container.querySelector('img')).not.toBeInTheDocument()
  })

  it('renders photo when url is provided', () => {
    const { container } = render(<MemberAvatar photoUrl="https://t.me/i/userpic/320/a.svg" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://t.me/i/userpic/320/a.svg')
  })
})
