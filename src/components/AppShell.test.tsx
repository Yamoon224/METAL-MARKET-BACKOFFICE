import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppShell } from './AppShell'
import { NAV_ITEMS } from '@/lib/navigation'
import * as authApi from '@/features/auth/api'
import * as sessionHook from '@/features/auth/useSession'

const pushMock = vi.fn()

vi.mock('next/navigation', () => ({
  usePathname: () => '/produits',
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/features/auth/api', () => ({
  logout: vi.fn(),
}))

vi.mock('@/features/auth/useSession', () => ({
  useSession: vi.fn(),
}))

describe('AppShell', () => {
  beforeEach(() => {
    pushMock.mockClear()
    vi.mocked(authApi.logout).mockReset().mockResolvedValue(undefined)
    vi.mocked(sessionHook.useSession).mockReturnValue({
      data: { user: { id: 1, name: 'Admin', email: 'admin@metalmarket.ci', roles: ['admin'], is_active: true } },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)
  })

  it('renders every nav item', () => {
    render(<AppShell>Contenu</AppShell>)

    for (const item of NAV_ITEMS) {
      expect(screen.getByRole('link', { name: item.label })).toBeInTheDocument()
    }
  })

  it('hides admin-only nav items from managers', () => {
    vi.mocked(sessionHook.useSession).mockReturnValue({
      data: { user: { id: 2, name: 'Gérant', email: 'manager@metalmarket.ci', roles: ['manager'], is_active: true } },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)

    render(<AppShell>Contenu</AppShell>)

    expect(screen.queryByRole('link', { name: 'Équipe' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Produits' })).toBeInTheDocument()
  })

  it('marks the current section as active', () => {
    render(<AppShell>Contenu</AppShell>)

    expect(screen.getByRole('link', { name: 'Produits' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Commandes' })).not.toHaveAttribute('aria-current')
  })

  it("shows the connected user's name", () => {
    render(<AppShell>Contenu</AppShell>)

    expect(screen.getByText('Admin')).toBeInTheDocument()
  })

  it('renders the page content', () => {
    render(<AppShell>Contenu de la page</AppShell>)

    expect(screen.getByText('Contenu de la page')).toBeInTheDocument()
  })

  it('logs out and redirects to the login page (/)', async () => {
    const user = userEvent.setup()
    render(<AppShell>Contenu</AppShell>)

    await user.click(screen.getByRole('button', { name: /déconnexion/i }))

    expect(authApi.logout).toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith('/')
  })
})
