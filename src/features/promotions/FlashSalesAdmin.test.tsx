import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseOption } from '@/test/selectOption'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { createTestQueryWrapper } from '@/test/queryClientWrapper'
import { FlashSalesAdmin } from './FlashSalesAdmin'
import * as api from './api'
import type { FlashSale, VariantOption } from './types'

vi.mock('./api', () => ({
  fetchFlashSales: vi.fn(),
  createFlashSale: vi.fn(),
  updateFlashSale: vi.fn(),
  deleteFlashSale: vi.fn(),
  fetchVariantOptions: vi.fn(),
}))

const VARIANTS: VariantOption[] = [
  { id: uuid(10), label: 'Ø12 - barre 12 m', productName: 'Fer à béton' },
  { id: uuid(11), label: 'Ø14 - barre 12 m', productName: 'Fer à béton' },
]

const FLASH_SALE: FlashSale = {
  id: uuid(1),
  name: 'Vente de Noël',
  starts_at: '2026-12-01T00:00:00.000000Z',
  ends_at: '2026-12-10T00:00:00.000000Z',
  is_active: true,
  items: [{ id: uuid(100), product_variant_id: uuid(10), sale_price: 9000, variant_label: 'Ø12 - barre 12 m' }],
}

function paginated(data: FlashSale[]) {
  return { data, links: {}, meta: { current_page: 1, last_page: 1, total: data.length } }
}

function renderWithClient() {
  const { Wrapper } = createTestQueryWrapper()
  return render(<FlashSalesAdmin />, { wrapper: Wrapper })
}

describe('FlashSalesAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchFlashSales).mockReset().mockResolvedValue(paginated([FLASH_SALE]))
    vi.mocked(api.fetchVariantOptions).mockReset().mockResolvedValue(VARIANTS)
    vi.mocked(api.createFlashSale).mockReset()
    vi.mocked(api.updateFlashSale).mockReset()
    vi.mocked(api.deleteFlashSale).mockReset()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  it('lists existing flash sales with formatted dates', async () => {
    renderWithClient()

    expect(await screen.findByText('Vente de Noël')).toBeInTheDocument()
    expect(screen.getByText('01/12/2026 00:00')).toBeInTheDocument()
  })

  it('creates a flash sale with two items', async () => {
    vi.mocked(api.createFlashSale).mockResolvedValue({ ...FLASH_SALE, id: uuid(2) })
    const user = userEvent.setup()
    renderWithClient()

    await screen.findByText('Vente de Noël')
    await user.click(screen.getByRole('button', { name: /nouvelle vente flash/i }))

    await user.type(screen.getByLabelText('Nom'), 'Soldes janvier')
    await user.type(screen.getByLabelText('Début'), '2026-01-05T08:00')
    await user.type(screen.getByLabelText('Fin'), '2026-01-10T20:00')

    await user.click(screen.getByRole('button', { name: /ajouter un article/i }))
    await user.click(screen.getByRole('button', { name: /ajouter un article/i }))

    const selects = screen.getAllByRole('combobox')
    await chooseOption(user, selects[0], /Ø12/)
    await chooseOption(user, selects[1], /Ø14/)

    const priceInputs = screen.getAllByPlaceholderText('Prix promo')
    await user.type(priceInputs[0], '8000')
    await user.type(priceInputs[1], '9500')

    await user.click(screen.getByRole('button', { name: /^enregistrer$/i }))

    const expectedStart = new Date('2026-01-05T08:00').toISOString()
    const expectedEnd = new Date('2026-01-10T20:00').toISOString()

    await waitFor(() => {
      expect(api.createFlashSale).toHaveBeenCalledWith({
        name: 'Soldes janvier',
        starts_at: expectedStart,
        ends_at: expectedEnd,
        is_active: true,
        items: [
          { product_variant_id: uuid(10), sale_price: 8000 },
          { product_variant_id: uuid(11), sale_price: 9500 },
        ],
      })
    })
  })

  it('preserves an existing item id on edit and drops a removed item', async () => {
    vi.mocked(api.updateFlashSale).mockResolvedValue(FLASH_SALE)
    const user = userEvent.setup()
    renderWithClient()

    const row = (await screen.findByText('Vente de Noël')).closest('tr')!
    await user.click(within(row).getByRole('button', { name: /modifier/i }))

    await user.click(screen.getByRole('button', { name: /ajouter un article/i }))
    const selects = screen.getAllByRole('combobox')
    await chooseOption(user, selects[1], /Ø14/)
    const priceInputs = screen.getAllByPlaceholderText('Prix promo')
    await user.type(priceInputs[1], '7000')

    await user.click(screen.getByRole('button', { name: /^enregistrer$/i }))

    await waitFor(() => {
      expect(api.updateFlashSale).toHaveBeenCalledWith(
        uuid(1),
        expect.objectContaining({
          items: [
            { id: uuid(100), product_variant_id: uuid(10), sale_price: 9000 },
            { product_variant_id: uuid(11), sale_price: 7000 },
          ],
        }),
      )
    })
  })

  it('shows a 422 error when ends_at precedes starts_at', async () => {
    vi.mocked(api.createFlashSale).mockRejectedValue(
      new ApiError(422, {
        message: 'Erreur de validation.',
        errors: { ends_at: ['La date de fin doit être postérieure à la date de début.'] },
      }),
    )
    const user = userEvent.setup()
    renderWithClient()

    await screen.findByText('Vente de Noël')
    await user.click(screen.getByRole('button', { name: /nouvelle vente flash/i }))

    await user.type(screen.getByLabelText('Nom'), 'Test')
    await user.type(screen.getByLabelText('Début'), '2026-01-10T08:00')
    await user.type(screen.getByLabelText('Fin'), '2026-01-01T08:00')
    await user.click(screen.getByRole('button', { name: /^enregistrer$/i }))

    expect(
      await screen.findByText('La date de fin doit être postérieure à la date de début.'),
    ).toBeInTheDocument()
  })
})
