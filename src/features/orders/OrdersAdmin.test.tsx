import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseOption } from '@/test/selectOption'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { OrdersAdmin } from './OrdersAdmin'
import * as api from './api'
import * as invoicesApi from '@/features/invoices/api'
import type { Order } from './types'

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

vi.mock('@/features/invoices/api', () => ({ generateInvoice: vi.fn() }))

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
    vi.mocked(invoicesApi.generateInvoice).mockReset()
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

  it('generates the invoice of an order and links to it', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValueOnce({ data: [makeOrder()], meta: { current_page: 1, last_page: 1, total: 1 } })
    vi.mocked(invoicesApi.generateInvoice).mockResolvedValueOnce({
      data: { id: 7, number: 'FA-2026-0007', issued_on: '2026-11-30', order: makeOrder() },
      seller: { name: 'Metal Market', phone: null, address: null },
    })
    const user = userEvent.setup()
    render(<OrdersAdmin />)

    await screen.findByText('CMD-ABC123')
    await user.click(screen.getByRole('button', { name: /voir la commande/i }))
    await user.click(screen.getByRole('button', { name: 'Générer la facture' }))

    expect(invoicesApi.generateInvoice).toHaveBeenCalledWith(1)
    expect(await screen.findByRole('link', { name: 'Voir la facture FA-2026-0007' })).toHaveAttribute('href', '/factures/7')
  })

  it('does not offer to invoice a cancelled order', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValueOnce({ data: [makeOrder({ status: 'cancelled' })], meta: { current_page: 1, last_page: 1, total: 1 } })
    const user = userEvent.setup()
    render(<OrdersAdmin />)

    await screen.findByText('CMD-ABC123')
    await user.click(screen.getByRole('button', { name: /voir la commande/i }))

    expect(screen.getByRole('button', { name: 'Générer la facture' })).toBeDisabled()
  })

  it('shows the API message when the invoice cannot be generated', async () => {
    vi.mocked(api.fetchOrders).mockResolvedValueOnce({ data: [makeOrder()], meta: { current_page: 1, last_page: 1, total: 1 } })
    vi.mocked(invoicesApi.generateInvoice).mockRejectedValueOnce(
      new ApiError(422, { message: 'Invalide', errors: { order: ['Une commande annulée ne peut pas être facturée.'] } }),
    )
    const user = userEvent.setup()
    render(<OrdersAdmin />)

    await screen.findByText('CMD-ABC123')
    await user.click(screen.getByRole('button', { name: /voir la commande/i }))
    await user.click(screen.getByRole('button', { name: 'Générer la facture' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Une commande annulée ne peut pas être facturée.')
  })
})
