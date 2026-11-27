import { describe, expect, it } from 'vitest'
import { formatDateTime, formatDay } from './format'

describe('formatDay', () => {
  it('formats an ISO date as DD/MM/YYYY', () => {
    expect(formatDay('2026-11-27')).toBe('27/11/2026')
  })

  it('reads only the date part of a full datetime', () => {
    expect(formatDay('2026-01-05T10:00:00Z')).toBe('05/01/2026')
  })

  it('returns the raw input for an unparseable value', () => {
    expect(formatDay('not-a-date')).toBe('not-a-date')
  })
})

describe('formatDateTime', () => {
  it('formats a valid ISO datetime', () => {
    const result = formatDateTime('2026-11-27T10:05:00Z')
    expect(result).toMatch(/27\/11\/2026/)
    expect(result).not.toContain(',')
  })

  it('returns the raw input for an invalid datetime', () => {
    expect(formatDateTime('not-a-date')).toBe('not-a-date')
  })
})
