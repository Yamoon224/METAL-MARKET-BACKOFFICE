/** Pure data-table logic: cell comparison, sorting, search, pagination. No DOM access. */

export type CellValue = string | number | null | undefined
export type ColumnType = 'text' | 'number' | 'date'
export type SortDirection = 'asc' | 'desc'
export type SortState = { column: number; direction: SortDirection } | null

export const PAGE_SIZES = [10, 20, 50, 'all'] as const
export type PageSize = (typeof PAGE_SIZES)[number]
export const DEFAULT_PAGE_SIZE: PageSize = 10

/** Readable text for a value: what gets searched. */
export function cellText(value: CellValue): string {
  return value === null || value === undefined ? '' : String(value).replace(/\s+/g, ' ').trim()
}

const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

function isEmpty(value: CellValue): boolean {
  return cellText(value) === ''
}

/** Compares two values of a column according to its type; empty cells never reach this. */
export function compareValues(a: CellValue, b: CellValue, type: ColumnType): number {
  if (type === 'number') {
    return Number(a) - Number(b)
  }

  if (type === 'date') {
    return cellText(a) < cellText(b) ? -1 : cellText(a) > cellText(b) ? 1 : 0
  }

  return collator.compare(cellText(a), cellText(b))
}

/** Sorted indexes of a column's values. Empty cells always sort last, ascending or descending. */
export function sortedIndexes(values: readonly CellValue[], type: ColumnType, direction: SortDirection | null): number[] {
  const indexes = values.map((_, index) => index)
  if (direction === null) {
    return indexes
  }

  const sign = direction === 'asc' ? 1 : -1

  return indexes.sort((x, y) => {
    const emptyX = isEmpty(values[x])
    const emptyY = isEmpty(values[y])

    if (emptyX || emptyY) {
      return emptyX === emptyY ? x - y : emptyX ? 1 : -1
    }

    return sign * compareValues(values[x], values[y], type) || x - y
  })
}

/** Clicking a header cycles ascending -> descending -> back to the original order. */
export function nextSort(current: SortState, column: number): SortState {
  if (current?.column !== column) {
    return { column, direction: 'asc' }
  }

  return current.direction === 'asc' ? { column, direction: 'desc' } : null
}

/** Lowercase without accents, for a forgiving search. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Indexes of the rows whose text contains every word of the query. */
export function matchingIndexes(rowsText: readonly string[], query: string): number[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const all = rowsText.map((_, index) => index)
  if (words.length === 0) {
    return all
  }

  return all.filter((index) => {
    const haystack = normalize(rowsText[index])
    return words.every((word) => haystack.includes(word))
  })
}

export type PageWindow = { start: number; end: number; page: number; pages: number }

/** [start, end) window of a page; the requested page is clamped within bounds. */
export function pageWindow(total: number, size: number | 'all', page: number): PageWindow {
  if (size === 'all' || total === 0) {
    return { start: 0, end: total, page: 1, pages: 1 }
  }

  const pages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(Math.max(1, page), pages)
  const start = (current - 1) * size

  return { start, end: Math.min(total, start + size), page: current, pages }
}

/** "21-40 / 135"; "0 / 0" for an empty table. */
export function rangeLabel(window: PageWindow, total: number): string {
  return total === 0 ? '0 / 0' : `${window.start + 1}-${window.end} / ${total}`
}
