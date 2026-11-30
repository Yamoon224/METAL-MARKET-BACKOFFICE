import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { CategoriesAdmin } from './CategoriesAdmin'
import * as api from './api'
import type { Category } from './types'

vi.mock('./api', () => ({
  fetchCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))

const CATEGORY: Category = { id: uuid(1), name: 'Fer & acier', slug: 'fer-acier', icon: '🔩', sort_order: 1, is_active: true }

describe('CategoriesAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchCategories).mockReset().mockResolvedValue([CATEGORY])
    vi.mocked(api.createCategory).mockReset()
    vi.mocked(api.updateCategory).mockReset()
    vi.mocked(api.deleteCategory).mockReset()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('renders the category list', async () => {
    render(<CategoriesAdmin />)

    expect(await screen.findByText('Fer & acier')).toBeInTheDocument()
    expect(screen.getByText('fer-acier')).toBeInTheDocument()
  })

  it('creates a category with the typed values', async () => {
    vi.mocked(api.createCategory).mockResolvedValueOnce({ ...CATEGORY, id: uuid(2), name: 'Tôles' })
    const user = userEvent.setup()
    render(<CategoriesAdmin />)

    await screen.findByText('Fer & acier')
    await user.click(screen.getByRole('button', { name: /nouvelle catégorie/i }))

    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText(/^nom$/i), 'Tôles')
    await user.type(dialog.getByLabelText(/icône/i), '🏠')
    await user.click(dialog.getByRole('button', { name: /^enregistrer$/i }))

    await waitFor(() => {
      expect(api.createCategory).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Tôles', icon: '🏠', is_active: true }),
      )
    })
  })

  it('shows a 422 field error without closing the modal', async () => {
    vi.mocked(api.createCategory).mockRejectedValueOnce(
      new ApiError(422, { message: 'Erreur de validation.', errors: { name: ['Le nom est requis.'] } }),
    )
    const user = userEvent.setup()
    render(<CategoriesAdmin />)

    await screen.findByText('Fer & acier')
    await user.click(screen.getByRole('button', { name: /nouvelle catégorie/i }))
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText(/^nom$/i), 'x')
    await user.click(dialog.getByRole('button', { name: /^enregistrer$/i }))

    expect(await screen.findByText('Le nom est requis.')).toBeInTheDocument()
  })

  it('deletes a category after confirmation', async () => {
    vi.mocked(api.deleteCategory).mockResolvedValueOnce(undefined)
    const user = userEvent.setup()
    render(<CategoriesAdmin />)

    await screen.findByText('Fer & acier')
    await user.click(screen.getByRole('button', { name: /supprimer/i }))

    await waitFor(() => {
      expect(api.deleteCategory).toHaveBeenCalledWith(uuid(1))
    })
  })
})
