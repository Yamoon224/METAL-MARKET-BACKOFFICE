import { describe, expect, it } from 'vitest'
import {
  cellText,
  compareValues,
  matchingIndexes,
  nextSort,
  pageWindow,
  rangeLabel,
  sortedIndexes,
} from './table'

describe('cellText', () => {
  it('trims and collapses whitespace', () => {
    expect(cellText('  hello   world  ')).toBe('hello world')
  })

  it('returns an empty string for null/undefined', () => {
    expect(cellText(null)).toBe('')
    expect(cellText(undefined)).toBe('')
  })
})

describe('compareValues', () => {
  it('compares numbers numerically', () => {
    expect(compareValues(2, 10, 'number')).toBeLessThan(0)
  })

  it('compares text with French collation (accent/case insensitive)', () => {
    expect(compareValues('ecole', 'École', 'text')).toBe(0)
  })

  it('compares dates lexicographically on ISO strings', () => {
    expect(compareValues('2026-01-01', '2026-02-01', 'date')).toBeLessThan(0)
  })
})

describe('sortedIndexes', () => {
  it('returns the original order when direction is null', () => {
    expect(sortedIndexes([3, 1, 2], 'number', null)).toEqual([0, 1, 2])
  })

  it('sorts ascending and descending', () => {
    expect(sortedIndexes([3, 1, 2], 'number', 'asc')).toEqual([1, 2, 0])
    expect(sortedIndexes([3, 1, 2], 'number', 'desc')).toEqual([0, 2, 1])
  })

  it('always pushes empty cells last', () => {
    expect(sortedIndexes([null, 1, undefined, 2], 'number', 'asc')).toEqual([1, 3, 0, 2])
    expect(sortedIndexes([null, 1, undefined, 2], 'number', 'desc')).toEqual([3, 1, 0, 2])
  })
})

describe('nextSort', () => {
  it('cycles asc -> desc -> none for the same column', () => {
    expect(nextSort(null, 0)).toEqual({ column: 0, direction: 'asc' })
    expect(nextSort({ column: 0, direction: 'asc' }, 0)).toEqual({ column: 0, direction: 'desc' })
    expect(nextSort({ column: 0, direction: 'desc' }, 0)).toBeNull()
  })

  it('starts fresh at asc when switching column', () => {
    expect(nextSort({ column: 0, direction: 'desc' }, 1)).toEqual({ column: 1, direction: 'asc' })
  })
})

describe('matchingIndexes', () => {
  it('returns every index for an empty query', () => {
    expect(matchingIndexes(['a', 'b'], '')).toEqual([0, 1])
  })

  it('matches case- and accent-insensitively', () => {
    expect(matchingIndexes(['Fer à béton', 'Tôle'], 'FER BETON')).toEqual([0])
  })

  it('requires every word of a multi-word query', () => {
    expect(matchingIndexes(['Fer à béton Ø12', 'Fer à béton Ø16'], 'beton 16')).toEqual([1])
  })
})

describe('pageWindow', () => {
  it('clamps the window within the available pages', () => {
    expect(pageWindow(25, 10, 1)).toEqual({ start: 0, end: 10, page: 1, pages: 3 })
    expect(pageWindow(25, 10, 3)).toEqual({ start: 20, end: 25, page: 3, pages: 3 })
    expect(pageWindow(25, 10, 99)).toEqual({ start: 20, end: 25, page: 3, pages: 3 })
  })

  it('returns everything on one page for "all"', () => {
    expect(pageWindow(25, 'all', 1)).toEqual({ start: 0, end: 25, page: 1, pages: 1 })
  })

  it('handles an empty table', () => {
    expect(pageWindow(0, 10, 1)).toEqual({ start: 0, end: 0, page: 1, pages: 1 })
  })
})

describe('rangeLabel', () => {
  it('formats a non-empty range', () => {
    expect(rangeLabel({ start: 0, end: 10, page: 1, pages: 3 }, 25)).toBe('1-10 / 25')
  })

  it('formats an empty table', () => {
    expect(rangeLabel({ start: 0, end: 0, page: 1, pages: 1 }, 0)).toBe('0 / 0')
  })
})
