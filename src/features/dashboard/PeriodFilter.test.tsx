import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PeriodFilter, toDateInput, validateRange } from './PeriodFilter'

describe('validateRange', () => {
  it('accepts a single day and an ordinary range', () => {
    expect(validateRange('2026-11-01', '2026-11-01')).toBeNull()
    expect(validateRange('2026-11-01', '2026-11-30')).toBeNull()
  })

  it('requires both dates', () => {
    expect(validateRange('', '2026-11-30')).toMatch(/deux dates/)
    expect(validateRange('2026-11-01', '')).toMatch(/deux dates/)
  })

  it('rejects an end date in the future when today is given', () => {
    expect(validateRange('2026-11-01', '2026-12-01', '2026-11-30')).toMatch(/futur/)
    expect(validateRange('2026-11-01', '2026-11-30', '2026-11-30')).toBeNull()
  })

  it('rejects an end before the start', () => {
    expect(validateRange('2026-11-10', '2026-11-01')).toMatch(/précéder/)
  })

  it('rejects ranges longer than 366 days', () => {
    expect(validateRange('2025-01-01', '2026-01-02')).toMatch(/366/)
    expect(validateRange('2025-11-30', '2026-11-30')).toBeNull()
  })
})

describe('toDateInput', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(toDateInput(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('PeriodFilter', () => {
  it('applies a custom range', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={onChange} />)

    expect(screen.queryByLabelText('Du')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))
    await user.type(screen.getByLabelText('Du'), '2026-11-01')
    await user.type(screen.getByLabelText('Au'), '2026-11-15')
    await user.click(screen.getByRole('button', { name: /appliquer/i }))

    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-01', to: '2026-11-15' })
  })

  it('shows an error instead of applying an invalid range', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))
    await user.click(screen.getByRole('button', { name: /appliquer/i }))

    expect(screen.getByRole('alert')).toHaveTextContent('Renseignez les deux dates.')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('selects a preset and marks it pressed only when no custom range is active', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(<PeriodFilter value={{ from: '2026-11-01', to: '2026-11-15' }} onChange={onChange} />)

    expect(screen.getByRole('button', { name: '30 jours' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByLabelText('Du')).toHaveValue('2026-11-01')

    await user.click(screen.getByRole('button', { name: '7 jours' }))
    expect(onChange).toHaveBeenCalledWith(7)

    rerender(<PeriodFilter value={7} onChange={onChange} />)
    expect(screen.queryByLabelText('Du')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '7 jours' })).toHaveAttribute('aria-pressed', 'true')
  })
})
