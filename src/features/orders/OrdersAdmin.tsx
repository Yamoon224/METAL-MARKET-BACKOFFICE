'use client'

import { SearchSelect } from '@/components/ui/SearchSelect'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { DataTable, type Column, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Button } from '@/components/ui/Button'
import { ORDER_STATUS_MAP, StatusBadge } from '@/components/ui/StatusBadge'
import { formatFcfa } from '@/lib/currency'
import { dateCell, moneyCell } from '@/lib/table/cells'
import { ApiError } from '@/lib/apiClient'
import { generateInvoice } from '@/features/invoices/api'
import { fetchOrders, updateOrderStatus } from './api'
import type { Order, OrderStatus } from './types'

const STATUS_FILTERS: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'pending', label: 'En attente' },
  { value: 'confirmed', label: 'Confirmée' },
  { value: 'delivered', label: 'Livrée' },
  { value: 'cancelled', label: 'Annulée' },
]

const STATUS_OPTIONS: OrderStatus[] = ['pending', 'confirmed', 'delivered', 'cancelled']

const COLUMNS: Column[] = [
  { header: 'Référence' },
  { header: 'Client' },
  { header: 'Téléphone' },
  { header: 'Total', type: 'number', align: 'right' },
  { header: 'Statut' },
  { header: 'Créée le', type: 'date' },
  { header: 'Actions', actions: true },
]

export function OrdersAdmin() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [orders, setOrders] = useState<Order[]>([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Order | null>(null)
  const [statusDraft, setStatusDraft] = useState<OrderStatus>('pending')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [invoice, setInvoice] = useState<{ id: number; number: string } | null>(null)
  const [invoicing, setInvoicing] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await fetchOrders(statusFilter, page)
      setOrders(response.data)
      setMeta(response.meta)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  useEffect(() => {
    load()
  }, [load])

  function openDetails(order: Order) {
    setSelected(order)
    setStatusDraft(order.status)
    setModalError(null)
    setInvoice(null)
  }

  async function handleGenerateInvoice() {
    if (!selected) {
      return
    }

    setInvoicing(true)
    setModalError(null)

    try {
      const response = await generateInvoice(selected.id)
      setInvoice({ id: response.data.id, number: response.data.number })
    } catch (error) {
      if (error instanceof ApiError) {
        setModalError(error.body.errors?.order?.[0] ?? error.body.message)
      } else {
        setModalError('Une erreur est survenue.')
      }
    } finally {
      setInvoicing(false)
    }
  }

  async function handleStatusChange() {
    if (!selected) {
      return
    }

    setSubmitting(true)
    setModalError(null)

    try {
      const response = await updateOrderStatus(selected.id, statusDraft)
      setSelected(response.data)
      setOrders((current) => current.map((order) => (order.id === response.data.id ? response.data : order)))
    } catch (error) {
      if (error instanceof ApiError) {
        setModalError(error.body.errors?.status?.[0] ?? error.body.message)
      } else {
        setModalError('Une erreur est survenue.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const rows: Row[] = orders.map((order) => ({
    key: order.id,
    cells: [
      order.reference,
      order.customer_name,
      order.customer_phone,
      moneyCell(order.total),
      {
        value: order.status,
        text: ORDER_STATUS_MAP.label[order.status] ?? order.status,
        node: <StatusBadge status={order.status} map={ORDER_STATUS_MAP} />,
      },
      dateCell(order.created_at, true),
      {
        value: '',
        node: <ActionIcon icon="eye" label="Voir la commande" onClick={() => openDetails(order)} />,
      },
    ],
  }))

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => {
              setStatusFilter(filter.value)
              setPage(1)
            }}
            className={`rounded-full border px-3 py-1 text-sm ${
              statusFilter === filter.value
                ? 'border-accent-500 bg-accent-soft font-semibold text-accent-600'
                : 'border-border bg-background text-brand-700 hover:border-accent-400 hover:text-brand-900'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <DataTable columns={COLUMNS} rows={rows} loading={loading} paginate={false} emptyMessage="Aucune commande." />

      <div className="mt-3 flex items-center justify-between text-sm text-brand-700">
        <span>
          Page {meta.current_page} / {meta.last_page} ({meta.total} commandes)
        </span>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Précédent
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= meta.last_page}
            onClick={() => setPage((current) => current + 1)}
          >
            Suivant
          </Button>
        </div>
      </div>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `Commande ${selected.reference}` : 'Commande'}
        size="lg"
        footer={
          selected && (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Fermer
              </Button>
              {invoice ? (
                <Link
                  href={`/factures/${invoice.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-accent-500 px-5 py-2 text-sm font-semibold text-accent-600 transition-colors hover:bg-accent-soft"
                >
                  Voir la facture {invoice.number}
                </Link>
              ) : (
                <Button variant="secondary" onClick={handleGenerateInvoice} disabled={invoicing || selected.status === 'cancelled'}>
                  {invoicing ? 'Génération…' : 'Générer la facture'}
                </Button>
              )}
              <Button onClick={handleStatusChange} disabled={submitting || statusDraft === selected.status}>
                {submitting ? 'Mise à jour…' : 'Mettre à jour le statut'}
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-4 text-sm">
            {modalError && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-red-700">
                {modalError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="font-medium text-brand-900">{selected.customer_name}</p>
                <p className="text-brand-700">{selected.customer_phone}</p>
              </div>
              <div>
                <p className="text-brand-700">{selected.delivery_address}</p>
                {selected.commune && <p className="text-brand-700">{selected.commune}</p>}
              </div>
            </div>

            {selected.notes && <p className="text-brand-700">Notes : {selected.notes}</p>}

            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-brand-700">
                <tr>
                  <th className="py-2">Produit</th>
                  <th className="py-2">Variante</th>
                  <th className="py-2 text-right">Qté</th>
                  <th className="py-2 text-right">PU</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {selected.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2">{item.product_name}</td>
                    <td className="py-2">{item.variant_label}</td>
                    <td className="py-2 text-right">{item.quantity}</td>
                    <td className="py-2 text-right">{formatFcfa(item.unit_price)}</td>
                    <td className="py-2 text-right">{formatFcfa(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <p className="font-semibold text-brand-900">Total : {formatFcfa(selected.total)}</p>
              <div className="flex items-center gap-2">
                <span>Statut</span>
                <div className="w-44">
                  <SearchSelect
                    aria-label="Statut"
                    value={statusDraft}
                    onChange={(value) => setStatusDraft(value as OrderStatus)}
                    options={STATUS_OPTIONS.map((status) => ({ value: status, label: ORDER_STATUS_MAP.label[status] }))}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
