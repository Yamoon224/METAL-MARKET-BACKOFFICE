import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseOption } from '@/test/selectOption'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '@/lib/apiClient'
import { QuotesAdmin } from './QuotesAdmin'
import * as api from './api'
import type { QuoteRequest } from './types'

vi.mock('./api', () => ({
  fetchQuoteRequests: vi.fn(),
  fetchQuoteRequest: vi.fn(),
  updateQuoteStatus: vi.fn(),
}))

function makeQuote(overrides: Partial<QuoteRequest> = {}): QuoteRequest {
  return {
    id: uuid(1),
    reference: 'DEV-XYZ789',
    customer_name: 'Mamadou Traoré',
    customer_phone: '0707000000',
    project_description: 'Construction d’un entrepôt de 400 m² à Yopougon.',
    desired_items: 'Fer à béton Ø12 et Ø16, tôles bac acier',
    status: 'new',
    created_at: '2026-11-27T09:00:00Z',
    ...overrides,
  }
}

describe('QuotesAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchQuoteRequests).mockReset()
    vi.mocked(api.updateQuoteStatus).mockReset()
  })

  it('loads and renders quote requests with a status badge', async () => {
    vi.mocked(api.fetchQuoteRequests).mockResolvedValueOnce({
      data: [makeQuote()],
      meta: { current_page: 1, last_page: 1, total: 1 },
    })

    render(<QuotesAdmin />)

    expect(await screen.findByText('DEV-XYZ789')).toBeInTheDocument()
    expect(screen.getByText('Nouveau')).toBeInTheDocument()
    expect(api.fetchQuoteRequests).toHaveBeenCalledWith('all', 1)
  })

  it('refetches with the selected status filter', async () => {
    vi.mocked(api.fetchQuoteRequests).mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, total: 0 },
    })

    const user = userEvent.setup()
    render(<QuotesAdmin />)

    await waitFor(() => expect(api.fetchQuoteRequests).toHaveBeenCalledWith('all', 1))

    await user.click(screen.getByRole('button', { name: 'Contactée' }))

    await waitFor(() => expect(api.fetchQuoteRequests).toHaveBeenCalledWith('contacted', 1))
  })

  it('shows the full project description and desired items in the detail modal', async () => {
    vi.mocked(api.fetchQuoteRequests).mockResolvedValueOnce({
      data: [makeQuote()],
      meta: { current_page: 1, last_page: 1, total: 1 },
    })

    const user = userEvent.setup()
    render(<QuotesAdmin />)

    await screen.findByText('DEV-XYZ789')
    await user.click(screen.getByRole('button', { name: /voir le devis/i }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/entrepôt de 400 m²/i)).toBeInTheDocument()
    expect(dialog.getByText(/tôles bac acier/i)).toBeInTheDocument()
  })

  it('updates the quote status and shows a 422 error when rejected', async () => {
    vi.mocked(api.fetchQuoteRequests).mockResolvedValueOnce({
      data: [makeQuote()],
      meta: { current_page: 1, last_page: 1, total: 1 },
    })
    vi.mocked(api.updateQuoteStatus).mockRejectedValueOnce(
      new ApiError(422, { message: 'Invalide', errors: { status: ['Statut invalide.'] } }),
    )

    const user = userEvent.setup()
    render(<QuotesAdmin />)

    await screen.findByText('DEV-XYZ789')
    await user.click(screen.getByRole('button', { name: /voir le devis/i }))

    await chooseOption(user, screen.getByLabelText('Statut'), 'Contacté')
    await user.click(screen.getByRole('button', { name: /mettre à jour le statut/i }))

    expect(await screen.findByText('Statut invalide.')).toBeInTheDocument()
    expect(api.updateQuoteStatus).toHaveBeenCalledWith(uuid(1), 'contacted')
  })
})
