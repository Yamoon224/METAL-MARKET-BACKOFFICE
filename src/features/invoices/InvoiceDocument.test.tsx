import { uuid } from '@/test/uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTestQueryWrapper } from '@/test/queryClientWrapper'
import { InvoiceDocument } from './InvoiceDocument'
import * as api from './api'
import type { InvoiceDetail } from './types'

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

vi.mock('next/navigation', () => ({ useParams: () => ({ id: '00000000-0000-4000-8000-000000000007' }) }))
vi.mock('./api', () => ({ fetchInvoice: vi.fn() }))

const DETAIL: InvoiceDetail = {
  data: {
    id: uuid(7),
    number: 'FA-2026-0007',
    issued_on: '2026-11-30',
    order: {
      id: uuid(1),
      reference: 'CMD-ABC123',
      customer_name: 'Awa Koné',
      customer_phone: '0700000000',
      delivery_address: 'Rue des Jardins',
      commune: 'Cocody',
      notes: null,
      status: 'confirmed',
      payment_method: 'cash_on_delivery',
      subtotal: 10000,
      total: 10000,
      items: [{ id: uuid(1), product_variant_id: uuid(1), product_name: 'Fer à béton', variant_label: 'Ø12', unit_price: 5000, quantity: 2, line_total: 10000 }],
      created_at: '2026-11-30T10:00:00Z',
    },
  },
  seller: { name: 'Metal Market', phone: '0707209779', address: 'Abidjan' },
}

describe('InvoiceDocument', () => {
  beforeEach(() => {
    vi.mocked(api.fetchInvoice).mockReset()
  })

  it('prints the number, date, parties, lines, total and the provider mention', async () => {
    vi.mocked(api.fetchInvoice).mockResolvedValue(DETAIL)
    const { Wrapper } = createTestQueryWrapper()
    render(<InvoiceDocument />, { wrapper: Wrapper })

    const sheet = await screen.findByRole('article', { name: 'Facture FA-2026-0007' })

    expect(api.fetchInvoice).toHaveBeenCalledWith(uuid(7))
    expect(sheet).toHaveTextContent('N° FA-2026-0007')
    expect(sheet).toHaveTextContent('Date : 30/11/2026')
    expect(sheet).toHaveTextContent('Commande : CMD-ABC123')
    expect(sheet).toHaveTextContent('Awa Koné')
    expect(sheet).toHaveTextContent('Tél. 0707209779')
    expect(sheet).toHaveTextContent('Fer à béton')
    expect(sheet).toHaveTextContent('Paiement à la livraison')
    expect(sheet).toHaveTextContent(/Total à payer/)
    expect(sheet).toHaveTextContent('Fourni par Metal Market')
  })

  it('opens the browser print dialog', async () => {
    vi.mocked(api.fetchInvoice).mockResolvedValue(DETAIL)
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const user = userEvent.setup()
    const { Wrapper } = createTestQueryWrapper()
    render(<InvoiceDocument />, { wrapper: Wrapper })

    await screen.findByRole('article')
    await user.click(screen.getByRole('button', { name: /imprimer/i }))

    expect(print).toHaveBeenCalled()
  })

  it('shows a message when the invoice does not exist', async () => {
    vi.mocked(api.fetchInvoice).mockRejectedValue(new Error('404'))
    const { Wrapper } = createTestQueryWrapper()
    render(<InvoiceDocument />, { wrapper: Wrapper })

    expect(await screen.findByRole('alert')).toHaveTextContent('Facture introuvable.')
  })
})
