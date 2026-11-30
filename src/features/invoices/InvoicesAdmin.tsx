'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { Icon } from '@/components/ui/Icon'
import { Pager } from '@/components/ui/Pager'
import { dateCell, moneyCell } from '@/lib/table/cells'
import { pageWindow } from '@/lib/table/table'
import { fetchInvoices } from './api'
import { DEFAULT_INVOICE_PAGE_SIZE, INVOICE_PAGE_SIZES, type Invoice } from './types'

export function InvoicesAdmin() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<number>(DEFAULT_INVOICE_PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    fetchInvoices(page, pageSize)
      .then((response) => {
        if (!cancelled) {
          setInvoices(response.data)
          setMeta(response.meta)
          setFailed(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [page, pageSize])

  const rows: Row[] = invoices.map((invoice) => ({
    key: invoice.id,
    cells: [
      { value: invoice.number, node: <span className="font-semibold text-brand-900">{invoice.number}</span> },
      dateCell(invoice.issued_on),
      invoice.order.reference,
      invoice.order.customer_name,
      moneyCell(invoice.order.total),
      {
        value: invoice.id,
        node: (
          <div className="flex justify-end">
            <Link
              href={`/factures/${invoice.id}`}
              aria-label={`Voir la facture ${invoice.number}`}
              title="Voir la facture"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-brand-700 transition-colors hover:bg-accent-soft hover:text-accent-600"
            >
              <Icon name="eye" className="h-4 w-4" />
            </Link>
          </div>
        ),
      },
    ],
  }))

  return (
    <div className="space-y-4">
      <h1>Factures</h1>

      <p className="text-sm text-brand-700">
        Les factures se génèrent depuis le détail d’une commande (bouton « Générer la facture »). Chaque commande n’a qu’une seule facture.
      </p>

      {failed && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Impossible de charger les factures.
        </p>
      )}

      <DataTable
        loading={loading}
        paginate={false}
        emptyMessage="Aucune facture générée pour le moment."
        columns={[
          { header: 'N° facture' },
          { header: 'Date', type: 'date' },
          { header: 'Commande' },
          { header: 'Client' },
          { header: 'Total', type: 'number', align: 'right' },
          { header: 'Actions', actions: true, align: 'right' },
        ]}
        rows={rows}
      />

      <Pager
        total={meta.total}
        size={pageSize}
        sizes={INVOICE_PAGE_SIZES}
        window={{ ...pageWindow(meta.total, pageSize, page), page, pages: meta.last_page }}
        onSize={(size) => setPageSize(size === 'all' ? DEFAULT_INVOICE_PAGE_SIZE : size)}
        onPage={setPage}
      />
    </div>
  )
}
