import { describe, expect, it } from 'vitest'
import { dateCell, moneyCell } from './cells'

describe('moneyCell', () => {
  it('sorts on the raw amount and displays the formatted text', () => {
    const cell = moneyCell(12500)
    expect(cell.value).toBe(12500)
    expect(cell.text).toContain('FCFA')
    expect(cell.node).toBe(cell.text)
  })
})

describe('dateCell', () => {
  it('returns null for a missing date', () => {
    expect(dateCell(null)).toBeNull()
    expect(dateCell(undefined)).toBeNull()
  })

  it('formats a date-only value without time', () => {
    const cell = dateCell('2026-11-27')
    expect(cell?.value).toBe('2026-11-27')
    expect(cell?.text).toBe('27/11/2026')
  })

  it('formats with time when requested', () => {
    const cell = dateCell('2026-11-27T10:05:00Z', true)
    expect(cell?.text).toMatch(/27\/11\/2026/)
    expect(cell?.text).toMatch(/\d{2}:\d{2}/)
  })
})
