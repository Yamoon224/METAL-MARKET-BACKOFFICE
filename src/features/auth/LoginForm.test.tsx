import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { LoginForm } from './LoginForm'
import * as api from './api'

const pushMock = vi.fn()
let searchParams = new URLSearchParams()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => searchParams,
}))

vi.mock('./api', () => ({
  login: vi.fn(),
}))

describe('LoginForm', () => {
  beforeEach(() => {
    pushMock.mockClear()
    vi.mocked(api.login).mockReset()
    searchParams = new URLSearchParams()
  })

  it('submits the typed credentials and redirects to the dashboard on success', async () => {
    vi.mocked(api.login).mockResolvedValueOnce({
      user: { id: uuid(1), name: 'Admin', email: 'admin@metalmarket.ci', roles: ['admin'], is_active: true },
    })

    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'admin@metalmarket.ci')
    await user.type(screen.getByLabelText(/mot de passe/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /se connecter/i }))

    await waitFor(() => {
      expect(api.login).toHaveBeenCalledWith({
        email: 'admin@metalmarket.ci',
        password: 'secret123',
      })
      expect(pushMock).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('shows the field error returned by a 422 response and does not navigate', async () => {
    vi.mocked(api.login).mockRejectedValueOnce(
      new ApiError(422, {
        message: 'Erreur de validation.',
        errors: { email: ['Identifiants invalides.'] },
      }),
    )

    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'admin@metalmarket.ci')
    await user.type(screen.getByLabelText(/mot de passe/i), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /se connecter/i }))

    expect(await screen.findByText('Identifiants invalides.')).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('redirects to an allowed same-origin "next" path on success', async () => {
    searchParams = new URLSearchParams({ next: '/produits' })
    vi.mocked(api.login).mockResolvedValueOnce({
      user: { id: uuid(1), name: 'Admin', email: 'admin@metalmarket.ci', roles: ['admin'], is_active: true },
    })

    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'admin@metalmarket.ci')
    await user.type(screen.getByLabelText(/mot de passe/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /se connecter/i }))

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/produits')
    })
  })

  it('ignores a "next" path pointing to another origin and falls back to the dashboard', async () => {
    searchParams = new URLSearchParams({ next: '//evil.example.com/phish' })
    vi.mocked(api.login).mockResolvedValueOnce({
      user: { id: uuid(1), name: 'Admin', email: 'admin@metalmarket.ci', roles: ['admin'], is_active: true },
    })

    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'admin@metalmarket.ci')
    await user.type(screen.getByLabelText(/mot de passe/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /se connecter/i }))

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('shows a generic error banner for a non-validation failure', async () => {
    vi.mocked(api.login).mockRejectedValueOnce(
      new ApiError(500, { message: 'Erreur serveur.' }),
    )

    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText(/email/i), 'admin@metalmarket.ci')
    await user.type(screen.getByLabelText(/mot de passe/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /se connecter/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Erreur serveur.')
    expect(pushMock).not.toHaveBeenCalled()
  })
})
