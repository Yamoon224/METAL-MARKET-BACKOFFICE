import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseOption } from '@/test/selectOption'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductsAdmin } from './ProductsAdmin'
import * as api from './api'
import type { Category, Product } from './types'

vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api')
  return {
    ...actual,
    fetchProducts: vi.fn(),
    fetchCategories: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
  }
})

const CATEGORY: Category = { id: 1, name: 'Fer & acier', slug: 'fer-acier', icon: null, sort_order: 0, is_active: true }

const PRODUCT: Product = {
  id: 10,
  name: 'Fer à béton',
  slug: 'fer-a-beton',
  description: null,
  image_path: null,
  images: [],
  is_featured: false,
  is_active: true,
  category: CATEGORY,
  price_from: 5000,
  has_discount: false,
  variants: [
    { id: 100, label: 'Ø12', sku: 'FB-12', unit: 'barre', price: 5000, compare_at_price: null, effective_price: 5000, discount_percent: null, stock_quantity: 10, is_active: true },
    { id: 101, label: 'Ø14', sku: 'FB-14', unit: 'barre', price: 6000, compare_at_price: null, effective_price: 6000, discount_percent: null, stock_quantity: 5, is_active: true },
  ],
}

function paginated(data: Product[], page = 1, lastPage = 1) {
  return { data, meta: { current_page: page, last_page: lastPage, total: data.length } }
}

describe('ProductsAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchProducts).mockReset().mockResolvedValue(paginated([PRODUCT], 1, 2))
    vi.mocked(api.fetchCategories).mockReset().mockResolvedValue([CATEGORY])
    vi.mocked(api.createProduct).mockReset()
    vi.mocked(api.updateProduct).mockReset()
    vi.mocked(api.deleteProduct).mockReset()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('renders the product list with pagination controls', async () => {
    render(<ProductsAdmin />)

    expect(await screen.findByText('Fer à béton')).toBeInTheDocument()
    expect(screen.getByText(/page 1 \/ 2/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /suivant/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /précédent/i })).toBeDisabled()
  })

  it('asks for 12 products per page by default and shows the displayed range out of the total', async () => {
    vi.mocked(api.fetchProducts).mockResolvedValue({ data: [PRODUCT], meta: { current_page: 1, last_page: 4, total: 37 } })
    render(<ProductsAdmin />)

    expect(await screen.findByText('Fer à béton')).toBeInTheDocument()
    expect(api.fetchProducts).toHaveBeenCalledWith(1, 12)
    expect(screen.getByText('1-12 / 37')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Éléments par page' })).toHaveTextContent('12')
  })

  it('reloads from the first page when the page size changes', async () => {
    vi.mocked(api.fetchProducts).mockResolvedValue({ data: [PRODUCT], meta: { current_page: 1, last_page: 4, total: 37 } })
    const user = userEvent.setup()
    render(<ProductsAdmin />)
    await screen.findByText('Fer à béton')

    await chooseOption(user, screen.getByRole('combobox', { name: 'Éléments par page' }), '24')

    await waitFor(() => expect(api.fetchProducts).toHaveBeenLastCalledWith(1, 24))
  })

  it('shows the grid view with the same pager', async () => {
    window.localStorage.setItem('mm-products-view', 'grid')
    vi.mocked(api.fetchProducts).mockResolvedValue({ data: [PRODUCT], meta: { current_page: 1, last_page: 4, total: 37 } })
    render(<ProductsAdmin />)

    expect(await screen.findByRole('button', { name: 'Modifier Fer à béton' })).toBeInTheDocument()
    expect(screen.getByText('1-12 / 37')).toBeInTheDocument()
    window.localStorage.clear()
  })

  it('creates a product with two variant rows and the right payload shape', async () => {
    // Many keystrokes across two variant rows under a loaded jsdom env can
    // exceed the default 5s test timeout; this is interaction-heavy, not hung.
    vi.mocked(api.createProduct).mockResolvedValueOnce(PRODUCT)
    const user = userEvent.setup()
    render(<ProductsAdmin />)

    await screen.findByText('Fer à béton')
    await user.click(screen.getByRole('button', { name: /nouveau produit/i }))

    const dialog = within(screen.getByRole('dialog'))
    await chooseOption(user, dialog.getByLabelText(/catégorie/i), 'Fer & acier')
    await user.type(dialog.getByLabelText(/^nom$/i), 'Tôle bac acier')

    await user.type(dialog.getByLabelText(/libellé variante 1/i), 'Longueur 2m')
    await user.type(dialog.getByLabelText(/sku variante 1/i), 'TB-2M')
    await user.type(dialog.getByLabelText(/unité variante 1/i), 'pièce')
    fireEvent.change(dialog.getByLabelText(/prix variante 1/i), { target: { value: '8000' } })

    await user.click(dialog.getByRole('button', { name: /ajouter une variante/i }))
    await user.type(dialog.getByLabelText(/libellé variante 2/i), 'Longueur 3m')
    await user.type(dialog.getByLabelText(/sku variante 2/i), 'TB-3M')
    await user.type(dialog.getByLabelText(/unité variante 2/i), 'pièce')
    fireEvent.change(dialog.getByLabelText(/prix variante 2/i), { target: { value: '11000' } })

    await user.click(dialog.getByRole('button', { name: /^enregistrer$/i }))

    await waitFor(() => {
      expect(api.createProduct).toHaveBeenCalledTimes(1)
    })

    const payload = vi.mocked(api.createProduct).mock.calls[0][0]
    expect(payload.category_id).toBe(1)
    expect(payload.name).toBe('Tôle bac acier')
    expect(payload.variants).toHaveLength(2)
    expect(payload.variants[0]).not.toHaveProperty('id')
    expect(payload.variants[1]).not.toHaveProperty('id')
    expect(payload.variants[0]).toMatchObject({ label: 'Longueur 2m', sku: 'TB-2M', unit: 'pièce', price: 8000 })
    expect(payload.variants[1]).toMatchObject({ label: 'Longueur 3m', sku: 'TB-3M', unit: 'pièce', price: 11000 })
  }, 15000)

  it('preserves the id of an edited variant and omits a removed one', async () => {
    vi.mocked(api.updateProduct).mockResolvedValueOnce(PRODUCT)
    const user = userEvent.setup()
    render(<ProductsAdmin />)

    await screen.findByText('Fer à béton')
    await user.click(screen.getByRole('button', { name: /modifier/i }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByLabelText(/libellé variante 1/i)).toHaveValue('Ø12')
    expect(dialog.getByLabelText(/libellé variante 2/i)).toHaveValue('Ø14')

    // Remove the second variant (Ø14).
    const deleteButtons = dialog.getAllByRole('button', { name: /supprimer la variante/i })
    await user.click(deleteButtons[deleteButtons.length - 1])

    fireEvent.change(dialog.getByLabelText(/prix variante 1/i), { target: { value: '5500' } })

    await user.click(dialog.getByRole('button', { name: /^enregistrer$/i }))

    await waitFor(() => {
      expect(api.updateProduct).toHaveBeenCalledTimes(1)
    })

    const [id, payload] = vi.mocked(api.updateProduct).mock.calls[0]
    expect(id).toBe(10)
    expect(payload.variants).toHaveLength(1)
    expect(payload.variants[0]).toMatchObject({ id: 100, label: 'Ø12', price: 5500 })
  })
})
