import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ORDER_STATUS_MAP, QUOTE_STATUS_MAP, StatusBadge } from './StatusBadge'

describe('StatusBadge', () => {
  it('renders the mapped French label for an order status', () => {
    render(<StatusBadge status="delivered" map={ORDER_STATUS_MAP} />)

    expect(screen.getByText('Livrée')).toBeInTheDocument()
  })

  it('renders the mapped French label for a quote status', () => {
    render(<StatusBadge status="new" map={QUOTE_STATUS_MAP} />)

    expect(screen.getByText('Nouveau')).toBeInTheDocument()
  })

  it('falls back to the raw status string when unmapped', () => {
    render(<StatusBadge status="unknown_status" map={ORDER_STATUS_MAP} />)

    expect(screen.getByText('unknown_status')).toBeInTheDocument()
  })
})
