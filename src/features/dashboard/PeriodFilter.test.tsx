import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  beforeEach(() => {
    // Only the clock is faked: user-event and timers keep running normally.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 30, 12))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not show the calendar until "Personnalisé" is clicked', async () => {
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={vi.fn()} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))

    expect(screen.getByText('Période personnalisée')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '15 novembre 2026' })).toBeInTheDocument()
  })

  it('picks a start then an end date and applies the range', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))
    expect(screen.getByRole('button', { name: 'Appliquer' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: '5 novembre 2026' }))
    expect(screen.getByText(/choisissez la date de fin/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '12 novembre 2026' }))
    expect(screen.getByText('05/11/2026')).toBeInTheDocument()
    expect(screen.getByText('12/11/2026')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-05', to: '2026-11-12' })
    expect(screen.queryByText('Période personnalisée')).not.toBeInTheDocument()
  })

  it('uses an earlier second click as the new start', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))
    await user.click(screen.getByRole('button', { name: '20 novembre 2026' }))
    await user.click(screen.getByRole('button', { name: '10 novembre 2026' }))
    await user.click(screen.getByRole('button', { name: '25 novembre 2026' }))
    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-10', to: '2026-11-25' })
  })

  it('accepts a single day (same day twice)', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))
    await user.click(screen.getByRole('button', { name: '8 novembre 2026' }))
    await user.click(screen.getByRole('button', { name: '8 novembre 2026' }))
    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    expect(onChange).toHaveBeenCalledWith({ from: '2026-11-08', to: '2026-11-08' })
  })

  it('disables future days and the next-month button', async () => {
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))

    expect(screen.getByRole('button', { name: '30 novembre 2026' })).toBeEnabled()
    expect(screen.getByRole('button', { name: '1 décembre 2026' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mois suivant' })).toBeDisabled()
  })

  it('navigates to the previous month', async () => {
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Personnalisé' }))
    await user.click(screen.getByRole('button', { name: 'Mois précédent' }))

    expect(screen.getByText('octobre 2026')).toBeInTheDocument()
  })

  it('shows the chosen range on the button and reopens on it', async () => {
    const user = userEvent.setup()
    render(<PeriodFilter value={{ from: '2026-10-05', to: '2026-10-20' }} onChange={vi.fn()} />)

    const button = screen.getByRole('button', { name: /05\/10\/2026 – 20\/10\/2026/ })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '30 jours' })).toHaveAttribute('aria-pressed', 'false')

    await user.click(button)
    expect(screen.getByText('octobre 2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '5 octobre 2026' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('selects a preset directly', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<PeriodFilter value={30} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: '7 jours' }))

    expect(onChange).toHaveBeenCalledWith(7)
  })
})
