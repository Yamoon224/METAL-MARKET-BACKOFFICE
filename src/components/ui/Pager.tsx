'use client'

import { pageWindow, rangeLabel, type PageWindow } from '@/lib/table/table'

export type PagerSize = number | 'all'

const buttonClass =
  'rounded-full border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40'

/** Same page-window calculation as DataTable, for lists that aren't rendered as a table. */
export function usePageWindow(total: number, size: PagerSize, page: number): PageWindow {
  return pageWindow(total, size, page)
}

export interface PagerProps {
  total: number
  size: PagerSize
  sizes: readonly PagerSize[]
  window: PageWindow
  onSize: (size: PagerSize) => void
  onPage: (page: number) => void
}

/** Pagination bar (page size, previous/next, displayed range) for non-table paginated lists. */
export function Pager({ total, size, sizes, window, onSize, onPage }: PagerProps) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <label className="flex items-center gap-2 text-brand-700">
        Afficher
        <select
          value={String(size)}
          onChange={(event) => {
            onSize(event.target.value === 'all' ? 'all' : Number(event.target.value))
            onPage(1)
          }}
          className="rounded-md border border-border bg-background px-2 py-1 text-sm"
        >
          {sizes.map((option) => (
            <option key={option} value={String(option)}>
              {option === 'all' ? 'Tous' : option}
            </option>
          ))}
        </select>
        par page
      </label>

      <nav aria-label="Pagination" className="flex items-center gap-2">
        <button type="button" className={buttonClass} disabled={window.page <= 1} onClick={() => onPage(window.page - 1)}>
          Précédent
        </button>
        <span className="text-brand-700">
          Page {window.page} / {window.pages}
        </span>
        <button type="button" className={buttonClass} disabled={window.page >= window.pages} onClick={() => onPage(window.page + 1)}>
          Suivant
        </button>
      </nav>

      <p className="text-brand-700" aria-live="polite">
        {rangeLabel(window, total)}
      </p>
    </div>
  )
}
