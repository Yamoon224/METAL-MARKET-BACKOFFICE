'use client'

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
  /** False: the list is already paginated by the server — all received rows are shown and the pager is hidden. */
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
  'rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40'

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
          <label className="flex w-full items-center gap-2 text-sm sm:w-auto">
            <span className="sr-only">Rechercher dans le tableau</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Rechercher…"
              className="w-full rounded-md sm:w-64 border border-border bg-background px-3 py-1.5 text-sm outline-none focus:border-accent-500"
            />
          </label>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-background">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface text-xs uppercase text-brand-700">
            <tr>
              {columns.map((column, index) => {
                const active = sort?.column === index ? sort.direction : null
                const align = column.align === 'right' ? 'text-right' : ''

                return (
                  <th key={index} scope="col" aria-sort={active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : undefined} className={`px-4 py-3 ${align}`}>
                    {column.actions ? (
                      <span className="sr-only">{column.header || 'Actions'}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSort(nextSort(sort, index))
                          setPage(1)
                        }}
                        className={`inline-flex items-center gap-1 font-semibold uppercase ${active ? 'text-brand-900' : ''}`}
                      >
                        {column.header}
                        <span aria-hidden className={active ? 'text-accent-500' : 'text-brand-700/40'}>
                          {active === 'asc' ? '▲' : active === 'desc' ? '▼' : '↕'}
                        </span>
                      </button>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 text-center text-brand-700" role="status">
                  Chargement…
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 text-center text-brand-700">
                  {query ? 'Aucun résultat pour cette recherche.' : emptyMessage}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <Fragment key={row.key}>
                  <tr className={`hover:bg-surface ${row.className ?? ''}`}>
                    {columns.map((column, index) => (
                      <td key={index} className={`px-4 py-3 ${column.align === 'right' ? 'text-right' : ''}`}>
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
          <label className="flex items-center gap-2 text-brand-700">
            Afficher
            <select
              value={String(size)}
              onChange={(event) => {
                setSize(event.target.value === 'all' ? 'all' : (Number(event.target.value) as PageSize))
                setPage(1)
              }}
              className="rounded-md border border-border bg-background px-2 py-1 text-sm"
            >
              {PAGE_SIZES.map((option) => (
                <option key={option} value={String(option)}>
                  {option === 'all' ? 'Tous' : option}
                </option>
              ))}
            </select>
            lignes
          </label>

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
