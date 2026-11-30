import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { InvoicesAdmin } from './InvoicesAdmin'
import * as api from './api'
import type { Invoice } from './types'

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

vi.mock('./api', () => ({ fetchInvoices: vi.fn() }))

const INVOICE = {
  id: 7,
  number: 'FA-2026-0007',
  issued_on: '2026-11-30',
  order: { reference: 'CMD-ABC123', customer_name: 'Awa Koné', total: 10000 },
} as Invoice

describe('InvoicesAdmin', () => {
  beforeEach(() => {
    vi.mocked(api.fetchInvoices).mockReset()
  })

  it('lists the invoices with a link to each one and the range out of the total', async () => {
    vi.mocked(api.fetchInvoices).mockResolvedValue({ data: [INVOICE], meta: { current_page: 1, last_page: 1, total: 1 } })
    render(<InvoicesAdmin />)

    expect(await screen.findByText('FA-2026-0007')).toBeInTheDocument()
    expect(screen.getByText('30/11/2026')).toBeInTheDocument()
    expect(screen.getByText('Awa Koné')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voir la facture FA-2026-0007' })).toHaveAttribute('href', '/factures/7')
    expect(screen.getByText('1-1 / 1')).toBeInTheDocument()
    expect(api.fetchInvoices).toHaveBeenCalledWith(1, 20)
  })

  it('shows an empty state', async () => {
    vi.mocked(api.fetchInvoices).mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } })
    render(<InvoicesAdmin />)

    expect(await screen.findByText('Aucune facture générée pour le moment.')).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    vi.mocked(api.fetchInvoices).mockRejectedValue(new Error('network'))
    render(<InvoicesAdmin />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger les factures.')
  })
})
