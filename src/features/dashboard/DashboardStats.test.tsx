import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTestQueryWrapper } from '@/test/queryClientWrapper'
import { formatFcfa } from '@/lib/currency'
import { DashboardStats } from './DashboardStats'
import * as api from './api'
import type { DashboardData } from './types'

vi.mock('./api', () => ({
  fetchDashboard: vi.fn(),
}))

const DATA: DashboardData = {
  pending_orders: 3,
  new_quotes: 2,
  products_count: 42,
  categories_count: 6,
  orders_total: 17,
  revenue_total: 1_250_000,
  days: 30,
  low_stock: [{ variant_id: uuid(1), product_name: 'Fer à béton', variant_label: 'Ø12 - barre 12 m', stock_quantity: 4 }],
  sales_by_day: [
    { date: '2026-11-26', orders: 1, revenue: 500_000 },
    { date: '2026-11-27', orders: 2, revenue: 750_000 },
  ],
}

describe('DashboardStats', () => {
  beforeEach(() => {
    vi.mocked(api.fetchDashboard).mockReset()
  })

  it('shows a loading placeholder before the data resolves', () => {
    vi.mocked(api.fetchDashboard).mockReturnValue(new Promise(() => {}))

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(screen.getByText('Commandes en attente')).toBeInTheDocument()
    expect(screen.getAllByText('…').length).toBeGreaterThan(0)
  })

  it('renders the tiles, the chart and the low-stock table', async () => {
    vi.mocked(api.fetchDashboard).mockResolvedValue(DATA)

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(await screen.findByText('42')).toBeInTheDocument()
    expect(screen.getByText('17')).toBeInTheDocument()
    const normalize = (text: string) => text.replace(/\s/g, ' ')
    expect(screen.getByText((content) => normalize(content) === normalize(formatFcfa(1_250_000)))).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /chiffre d'affaires par jour sur 2 jours/i })).toBeInTheDocument()
    expect(screen.getByText('Fer à béton')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /gérer les produits/i })).toHaveAttribute('href', '/produits')
  })

  it('refetches with the selected period', async () => {
    vi.mocked(api.fetchDashboard).mockResolvedValue(DATA)
    const user = userEvent.setup()

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    await waitFor(() => expect(api.fetchDashboard).toHaveBeenCalledWith(30))
    await user.click(screen.getByRole('button', { name: '7 jours' }))

    await waitFor(() => expect(api.fetchDashboard).toHaveBeenCalledWith(7))
    expect(screen.getByRole('button', { name: '7 jours' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows an empty message when nothing is low on stock', async () => {
    vi.mocked(api.fetchDashboard).mockResolvedValue({ ...DATA, low_stock: [] })

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(await screen.findByText('Aucun produit en stock bas.')).toBeInTheDocument()
  })

  it('shows an error state when the request fails', async () => {
    vi.mocked(api.fetchDashboard).mockRejectedValue(new Error('network error'))

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(await screen.findByRole('alert')).toHaveTextContent(/impossible de charger/i)
  })
})
