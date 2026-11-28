import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseOption } from '@/test/selectOption'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { OrdersAdmin } from './OrdersAdmin'
import * as api from './api'
import type { Order } from './types'

vi.mock('./api', () => ({
  fetchOrders: vi.fn(),
  fetchOrder: vi.fn(),
  updateOrderStatus: vi.fn(),
}))

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 1,
    reference: 'CMD-ABC123',
    customer_name: 'Awa Koné',
    customer_phone: '0700000000',
    delivery_address: 'Rue des Jardins',
    commune: 'Cocody',
    notes: null,
    status: 'pending',
    payment_method: 'cash_on_delivery',
    subtotal: 10000,
    total: 10000,
    items: [
      {
        id: 1,
        product_variant_id: 1,
        product_name: 'Fer à béton',
        variant_label: 'Ø12 - barre 12 m',
        unit_price: 5000,
        quantity: 2,
        line_total: 10000,
      },
    ],
    created_at: '2026-11-27T10:00:00Z',
    ...overrides,
  }
}

describe('OrdersAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchOrders).mockReset()
    vi.mocked(api.updateOrderStatus).mockReset()
  })

  it('loads and renders orders with a status badge', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValueOnce({
      data: [makeOrder()],
      meta: { current_page: 1, last_page: 1, total: 1 },
    })

    render(<OrdersAdmin />)

    expect(await screen.findByText('CMD-ABC123')).toBeInTheDocument()
    const row = screen.getByText('CMD-ABC123').closest('tr')
    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).getByText('En attente')).toBeInTheDocument()
    expect(api.fetchOrders).toHaveBeenCalledWith('all', 1)
  })

  it('refetches with the selected status filter', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, total: 0 },
    })

    const user = userEvent.setup()
    render(<OrdersAdmin />)

    await waitFor(() => expect(api.fetchOrders).toHaveBeenCalledWith('all', 1))

    await user.click(screen.getByRole('button', { name: 'Confirmée' }))

    await waitFor(() => expect(api.fetchOrders).toHaveBeenCalledWith('confirmed', 1))
  })

  it('shows order details and line items when opening the detail modal', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValueOnce({
      data: [makeOrder()],
      meta: { current_page: 1, last_page: 1, total: 1 },
    })

    const user = userEvent.setup()
    render(<OrdersAdmin />)

    await screen.findByText('CMD-ABC123')
    await user.click(screen.getByRole('button', { name: /voir la commande/i }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('Awa Koné')).toBeInTheDocument()
    expect(dialog.getByText('Fer à béton')).toBeInTheDocument()
  })

  it('updates the order status and shows a 422 error when rejected', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValueOnce({
      data: [makeOrder()],
      meta: { current_page: 1, last_page: 1, total: 1 },
    })
    vi.mocked(api.updateOrderStatus).mockRejectedValueOnce(
      new ApiError(422, { message: 'Invalide', errors: { status: ['Transition impossible.'] } }),
    )

    const user = userEvent.setup()
    render(<OrdersAdmin />)

    await screen.findByText('CMD-ABC123')
    await user.click(screen.getByRole('button', { name: /voir la commande/i }))

    await chooseOption(user, screen.getByLabelText('Statut'), 'Confirmée')
    await user.click(screen.getByRole('button', { name: /mettre à jour le statut/i }))

    expect(await screen.findByText('Transition impossible.')).toBeInTheDocument()
    expect(api.updateOrderStatus).toHaveBeenCalledWith(1, 'confirmed')
  })
})
