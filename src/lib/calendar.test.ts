import { describe, expect, it } from 'vitest'
import { addDays, formatShortDate, inclusiveSpan, monthGrid, shiftMonth } from './calendar'

describe('monthGrid', () => {
  it('returns 42 days starting on a Monday', () => {
    const grid = monthGrid('2026-11')

    expect(grid).toHaveLength(42)
    // 1 November 2026 is a Sunday: the grid starts on Monday 26 October.
    expect(grid[0]).toEqual({ date: '2026-10-26', inMonth: false })
    expect(grid[6]).toEqual({ date: '2026-11-01', inMonth: true })
  })

  it('flags only the days of the month as inMonth', () => {
    expect(monthGrid('2026-02').filter((day) => day.inMonth)).toHaveLength(28)
    expect(monthGrid('2028-02').filter((day) => day.inMonth)).toHaveLength(29)
  })
})

describe('date maths', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('counts an inclusive span', () => {
    expect(inclusiveSpan('2026-11-01', '2026-11-01')).toBe(1)
    expect(inclusiveSpan('2026-11-01', '2026-11-30')).toBe(30)
  })

  it('shifts months across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })

  it('formats a short date', () => {
    expect(formatShortDate('2026-11-05')).toBe('05/11/2026')
  })
})
