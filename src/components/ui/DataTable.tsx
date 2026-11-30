'use client'

import { Icon } from '@/components/ui/Icon'
import { SearchSelect } from '@/components/ui/SearchSelect'
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import {
  cellText,
  DEFAULT_PAGE_SIZE,
  matchingIndexes,
  nextSort,
  PAGE_SIZES,
  pageWindow,
  rangeLabel,
  sortedIndexes,
  type CellValue,
  type ColumnType,
  type PageSize,
  type SortState,
} from '@/lib/table/table'

/** A cell: a plain value, or a value (for sorting) with its display (`node`) and searched text (`text`, defaults to the value). */
export type Cell = CellValue | { value: CellValue; node: ReactNode; text?: string }

export interface Column {
  header: string
  /** How to sort: "number" (amounts, quantities), "date" (ISO) or "text" (default). */
  type?: ColumnType
  align?: 'left' | 'right'
  /** Action column: neither sortable nor searched (its cell carries a `node`). */
  actions?: boolean
}

export interface Row {
  key: string | number
  cells: Cell[]
  className?: string
}

export interface DataTableProps {
  columns: readonly Column[]
  rows: readonly Row[]
  loading?: boolean
  emptyMessage?: string
  searchable?: boolean
  /** False: the list is already paginated by the server - all received rows are shown and the pager is hidden. */
  paginate?: boolean
  pageSize?: PageSize
}

function valueOf(cell: Cell): CellValue {
  return cell !== null && typeof cell === 'object' ? cell.value : cell
}

function textOf(cell: Cell): string {
  return cell !== null && typeof cell === 'object' && cell.text !== undefined ? cell.text : cellText(valueOf(cell))
}

function nodeOf(cell: Cell): ReactNode {
  if (cell !== null && typeof cell === 'object') {
    return cell.node
  }

  return cell === null || cell === undefined || cell === '' ? '-' : cell
}

const buttonClass =
  'rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:border-accent-500 hover:text-accent-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:text-inherit'

/**
 * Generic data table: sortable columns (ascending, descending, none), search across non-action
 * columns, and pagination. This is the shared backbone for every admin list screen.
 */
export function DataTable({
  columns,
  rows,
  loading = false,
  emptyMessage = 'Aucune donnée.',
  searchable = true,
  paginate = true,
  pageSize: initialPageSize = DEFAULT_PAGE_SIZE,
}: DataTableProps) {
  const [sort, setSort] = useState<SortState>(null)
  const [query, setQuery] = useState('')
  const [size, setSize] = useState<PageSize>(initialPageSize)
  const [page, setPage] = useState(1)

  const dataColumns = useMemo(
    () => columns.map((column, index) => ({ column, index })).filter(({ column }) => !column.actions),
    [columns],
  )

  const ordered = useMemo(() => {
    const texts = rows.map((row) => dataColumns.map(({ index }) => textOf(row.cells[index])).join(' '))
    const kept = matchingIndexes(texts, query)

    if (!sort) {
      return kept.map((i) => rows[i])
    }

    const values = kept.map((i) => valueOf(rows[i].cells[sort.column]))
    return sortedIndexes(values, columns[sort.column]?.type ?? 'text', sort.direction).map((i) => rows[kept[i]])
  }, [rows, query, sort, columns, dataColumns])

  const window = pageWindow(ordered.length, paginate ? size : 'all', page)
  const visible = ordered.slice(window.start, window.end)

  return (
    <div>
      {searchable && (
        <div className="mb-3 flex items-center gap-2">
          <label className="relative flex w-full items-center text-sm sm:w-auto">
            <Icon name="search" className="pointer-events-none absolute left-4 h-4 w-4 text-brand-700" />
            <span className="sr-only">Rechercher dans le tableau</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Rechercher…"
              className="w-full rounded-full border border-accent-500 bg-background py-2 pl-10 pr-4 text-sm outline-none transition-colors sm:w-72"
            />
          </label>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-background shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-gradient-to-r from-accent-500 to-accent-600 text-xs uppercase tracking-wide text-white">
            <tr>
              {columns.map((column, index) => {
                const active = sort?.column === index ? sort.direction : null
                const align = column.align === 'right' ? 'text-right' : ''

                return (
                  <th key={index} scope="col" aria-sort={active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : undefined} className={`px-3 py-2 ${align}`}>
                    {column.actions ? (
                      <span className="sr-only">{column.header || 'Actions'}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSort(nextSort(sort, index))
                          setPage(1)
                        }}
                        className={`inline-flex items-center gap-1 font-semibold uppercase ${active ? 'text-white' : 'text-white/90'}`}
                      >
                        {column.header}
                        <span aria-hidden className={active ? 'text-white' : 'text-white/50'}>
                          {active === 'asc' ? '▲' : active === 'desc' ? '▼' : '↕'}
                        </span>
                      </button>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-brand-700" role="status">
                  Chargement…
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-6 text-center text-brand-700">
                  {query ? 'Aucun résultat pour cette recherche.' : emptyMessage}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <Fragment key={row.key}>
                  <tr className={`even:bg-slate-50 hover:bg-accent-soft ${row.className ?? ''}`}>
                    {columns.map((column, index) => (
                      <td key={index} className={`px-3 py-1.5 ${column.align === 'right' ? 'text-right' : ''}`}>
                        {nodeOf(row.cells[index])}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {paginate && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-brand-700">
            Afficher
            <div className="w-24">
              <SearchSelect
                aria-label="Lignes par page"
                value={String(size)}
                onChange={(value) => {
                  setSize(value === 'all' ? 'all' : (Number(value) as PageSize))
                  setPage(1)
                }}
                options={PAGE_SIZES.map((option) => ({ value: String(option), label: option === 'all' ? 'Tous' : String(option) }))}
              />
            </div>
            lignes
          </div>

          <nav aria-label="Pagination du tableau" className="flex items-center gap-2">
            <button type="button" className={buttonClass} disabled={window.page <= 1} onClick={() => setPage(window.page - 1)}>
              Précédent
            </button>
            <span className="text-brand-700">
              Page {window.page} / {window.pages}
            </span>
            <button type="button" className={buttonClass} disabled={window.page >= window.pages} onClick={() => setPage(window.page + 1)}>
              Suivant
            </button>
          </nav>

          <p className="text-brand-700" aria-live="polite">
            {rangeLabel(window, ordered.length)}
            {ordered.length !== rows.length && ` (sur ${rows.length})`}
          </p>
        </div>
      )}
    </div>
  )
}
