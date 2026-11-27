import { describe, expect, it } from 'vitest'
import { formatFcfa } from './currency'

describe('formatFcfa', () => {
  it('formats zero', () => {
    expect(formatFcfa(0)).toBe('0 FCFA')
  })

  it('formats small amounts without decimals', () => {
    expect(formatFcfa(500)).toBe('500 FCFA')
  })

  it('groups thousands using the French locale separator', () => {
    const grouped = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(12500)
    expect(formatFcfa(12500)).toBe(`${grouped} FCFA`)
  })

  it('formats large (million-scale) amounts', () => {
    const grouped = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(2_450_000)
    expect(formatFcfa(2_450_000)).toBe(`${grouped} FCFA`)
  })

  it('never shows decimals even for fractional input', () => {
    const grouped = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(2000)
    expect(formatFcfa(1999.6)).toBe(`${grouped} FCFA`)
    expect(formatFcfa(1999.6)).not.toMatch(/[.,]\d/)
  })
})
