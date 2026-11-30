import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseOption } from '@/test/selectOption'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import * as sessionHook from '@/features/auth/useSession'
import { StaffAdmin } from './StaffAdmin'
import * as api from './api'
import type { StaffMember } from './types'

vi.mock('./api', () => ({
  fetchStaff: vi.fn(),
  createStaffMember: vi.fn(),
  updateStaffMember: vi.fn(),
  deleteStaffMember: vi.fn(),
}))

vi.mock('@/features/auth/useSession', () => ({
  useSession: vi.fn(),
}))

const MEMBERS: StaffMember[] = [
  { id: uuid(1), name: 'Awa Admin', email: 'awa@metalmarket.ci', roles: ['admin'], is_active: true },
  { id: uuid(2), name: 'Koffi Gérant', email: 'koffi@metalmarket.ci', roles: ['manager'], is_active: false },
]

function mockSession(roles: string[] | null, loading = false) {
  vi.mocked(sessionHook.useSession).mockReturnValue({
    data: roles ? { user: { id: uuid(1), name: 'Awa Admin', email: 'awa@metalmarket.ci', roles, is_active: true } } : null,
    isLoading: loading,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any)
}

vi.setConfig({ testTimeout: 20000 })

describe('StaffAdmin', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.mocked(api.fetchStaff).mockReset().mockResolvedValue(MEMBERS)
    vi.mocked(api.createStaffMember).mockReset().mockResolvedValue(MEMBERS[0])
    vi.mocked(api.updateStaffMember).mockReset().mockResolvedValue(MEMBERS[0])
    vi.mocked(api.deleteStaffMember).mockReset().mockResolvedValue(undefined)
    mockSession(['admin'])
  })

  it('shows a restricted-access message to managers and never calls the API', () => {
    mockSession(['manager'])

    render(<StaffAdmin />)

    expect(screen.getByRole('alert')).toHaveTextContent(/accès réservé aux administrateurs/i)
    expect(api.fetchStaff).not.toHaveBeenCalled()
  })

  it('lists the staff with role and status badges', async () => {
    render(<StaffAdmin />)

    const awa = (await screen.findByText('Awa Admin')).closest('tr') as HTMLElement
    expect(within(awa).getByText('Administrateur')).toBeInTheDocument()
    expect(within(awa).getByText('Actif')).toBeInTheDocument()

    const koffi = screen.getByText('Koffi Gérant').closest('tr') as HTMLElement
    expect(within(koffi).getByText('Gérant')).toBeInTheDocument()
    expect(within(koffi).getByText('Désactivé')).toBeInTheDocument()
  })

  it('creates a member with the typed values and the selected role', async () => {
    const user = userEvent.setup()
    render(<StaffAdmin />)
    await screen.findByText('Awa Admin')

    await user.click(screen.getByRole('button', { name: 'Nouveau membre' }))
    await user.type(screen.getByLabelText('Nom'), 'Mariam')
    await user.type(screen.getByLabelText('Email'), 'mariam@metalmarket.ci')
    await user.type(screen.getByLabelText('Mot de passe'), 'secret1234')
    await chooseOption(user, screen.getByLabelText('Rôle'), 'Administrateur')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() =>
      expect(api.createStaffMember).toHaveBeenCalledWith({
        name: 'Mariam',
        email: 'mariam@metalmarket.ci',
        password: 'secret1234',
        role: 'admin',
        is_active: true,
      }),
    )
    await waitFor(() => expect(api.fetchStaff).toHaveBeenCalledTimes(2))
  })

  it('omits the password on edit when left empty', async () => {
    const user = userEvent.setup()
    render(<StaffAdmin />)
    const row = (await screen.findByText('Koffi Gérant')).closest('tr') as HTMLElement

    await user.click(within(row).getByRole('button', { name: 'Modifier' }))
    await user.clear(screen.getByLabelText('Nom'))
    await user.type(screen.getByLabelText('Nom'), 'Koffi Y.')
    await user.click(screen.getByLabelText('Compte actif'))
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() =>
      expect(api.updateStaffMember).toHaveBeenCalledWith(uuid(2), {
        name: 'Koffi Y.',
        email: 'koffi@metalmarket.ci',
        role: 'manager',
        is_active: true,
      }),
    )
  })

  it('sends the new password on edit when typed', async () => {
    const user = userEvent.setup()
    render(<StaffAdmin />)
    const row = (await screen.findByText('Koffi Gérant')).closest('tr') as HTMLElement

    await user.click(within(row).getByRole('button', { name: 'Modifier' }))
    await user.type(screen.getByLabelText('Mot de passe'), 'nouveau-mdp-1')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() =>
      expect(api.updateStaffMember).toHaveBeenCalledWith(uuid(2), expect.objectContaining({ password: 'nouveau-mdp-1' })),
    )
  })

  it('shows field errors from a 422 inline', async () => {
    vi.mocked(api.createStaffMember).mockRejectedValueOnce(
      new ApiError(422, { message: 'Invalide', errors: { email: ['Cet email est déjà utilisé.'] } }),
    )
    const user = userEvent.setup()
    render(<StaffAdmin />)
    await screen.findByText('Awa Admin')

    await user.click(screen.getByRole('button', { name: 'Nouveau membre' }))
    await user.type(screen.getByLabelText('Nom'), 'Mariam')
    await user.type(screen.getByLabelText('Email'), 'awa@metalmarket.ci')
    await user.type(screen.getByLabelText('Mot de passe'), 'secret1234')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Cet email est déjà utilisé.')).toBeInTheDocument()
  })

  it('shows a business-rule 422 (last admin) in the form banner', async () => {
    vi.mocked(api.updateStaffMember).mockRejectedValueOnce(
      new ApiError(422, { message: 'Règle', errors: { staff: ['Impossible de retirer le dernier administrateur.'] } }),
    )
    const user = userEvent.setup()
    render(<StaffAdmin />)
    const row = (await screen.findByText('Awa Admin')).closest('tr') as HTMLElement

    await user.click(within(row).getByRole('button', { name: 'Modifier' }))
    await chooseOption(user, screen.getByLabelText('Rôle'), 'Gérant')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de retirer le dernier administrateur.')
  })

  it('deletes after confirmation and reloads the list', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<StaffAdmin />)
    const row = (await screen.findByText('Koffi Gérant')).closest('tr') as HTMLElement

    await user.click(within(row).getByRole('button', { name: 'Supprimer' }))

    await waitFor(() => expect(api.deleteStaffMember).toHaveBeenCalledWith(uuid(2)))
    await waitFor(() => expect(api.fetchStaff).toHaveBeenCalledTimes(2))
  })

  it('does not delete when the confirmation is declined', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<StaffAdmin />)
    const row = (await screen.findByText('Koffi Gérant')).closest('tr') as HTMLElement

    await user.click(within(row).getByRole('button', { name: 'Supprimer' }))

    expect(api.deleteStaffMember).not.toHaveBeenCalled()
  })

  it('shows the server message when deleting yourself is refused', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(api.deleteStaffMember).mockRejectedValueOnce(new ApiError(422, { message: 'Vous ne pouvez pas supprimer votre propre compte.' }))
    const user = userEvent.setup()
    render(<StaffAdmin />)
    const row = (await screen.findByText('Awa Admin')).closest('tr') as HTMLElement

    await user.click(within(row).getByRole('button', { name: 'Supprimer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Vous ne pouvez pas supprimer votre propre compte.')
  })
})
