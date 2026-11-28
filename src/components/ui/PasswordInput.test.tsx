import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PasswordInput } from './PasswordInput'

describe('PasswordInput', () => {
  it('hides the password by default', () => {
    render(<PasswordInput aria-label="Secret" />)

    expect(screen.getByLabelText('Secret')).toHaveAttribute('type', 'password')
  })

  it('toggles the visibility with the eye button', async () => {
    const user = userEvent.setup()
    render(<PasswordInput aria-label="Secret" />)

    await user.click(screen.getByRole('button', { name: 'Afficher' }))
    expect(screen.getByLabelText('Secret')).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Masquer' }))
    expect(screen.getByLabelText('Secret')).toHaveAttribute('type', 'password')
  })
})
