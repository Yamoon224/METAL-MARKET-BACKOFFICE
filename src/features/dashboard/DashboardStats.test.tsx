import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createTestQueryWrapper } from '@/test/queryClientWrapper'
import { DashboardStats } from './DashboardStats'
import * as api from './api'

vi.mock('./api', () => ({
  fetchDashboardStats: vi.fn(),
}))

describe('DashboardStats', () => {
  beforeEach(() => {
    vi.mocked(api.fetchDashboardStats).mockReset()
  })

  it('shows a loading placeholder before the stats resolve', () => {
    vi.mocked(api.fetchDashboardStats).mockReturnValue(new Promise(() => {}))

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(screen.getByText('Commandes en attente')).toBeInTheDocument()
    expect(screen.getAllByText('…').length).toBeGreaterThan(0)
  })

  it('renders all four stat tiles with the fetched counts', async () => {
    vi.mocked(api.fetchDashboardStats).mockResolvedValueOnce({
      pendingOrders: 3,
      newQuoteRequests: 2,
      totalProducts: 42,
      totalCategories: 6,
    })

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(await screen.findByText('3')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('6')).toBeInTheDocument()
  })

  it('shows an error state when the stats request fails', async () => {
    vi.mocked(api.fetchDashboardStats).mockRejectedValueOnce(new Error('network error'))

    const { Wrapper } = createTestQueryWrapper()
    render(<DashboardStats />, { wrapper: Wrapper })

    expect(await screen.findByRole('alert')).toHaveTextContent(/impossible de charger/i)
  })
})
