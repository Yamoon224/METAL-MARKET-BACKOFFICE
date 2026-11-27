'use client'

import { useCallback, useEffect, useState } from 'react'
import { DataTable, type Column, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Button } from '@/components/ui/Button'
import { QUOTE_STATUS_MAP, StatusBadge } from '@/components/ui/StatusBadge'
import { dateCell } from '@/lib/table/cells'
import { ApiError } from '@/lib/apiClient'
import { fetchQuoteRequests, updateQuoteStatus } from './api'
import type { QuoteRequest, QuoteStatus } from './types'

const STATUS_FILTERS: { value: QuoteStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'new', label: 'Nouvelle' },
  { value: 'contacted', label: 'Contactée' },
  { value: 'closed', label: 'Clôturée' },
]

const STATUS_OPTIONS: QuoteStatus[] = ['new', 'contacted', 'closed']

const COLUMNS: Column[] = [
  { header: 'Référence' },
  { header: 'Client' },
  { header: 'Téléphone' },
  { header: 'Projet' },
  { header: 'Statut' },
  { header: 'Créée le', type: 'date' },
  { header: 'Actions', actions: true },
]

function excerpt(text: string, max = 60): string {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

export function QuotesAdmin() {
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [quotes, setQuotes] = useState<QuoteRequest[]>([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<QuoteRequest | null>(null)
  const [statusDraft, setStatusDraft] = useState<QuoteStatus>('new')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const response = await fetchQuoteRequests(statusFilter, page)
      setQuotes(response.data)
      setMeta(response.meta)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  useEffect(() => {
    load()
  }, [load])

  function openDetails(quote: QuoteRequest) {
    setSelected(quote)
    setStatusDraft(quote.status)
    setModalError(null)
  }

  async function handleStatusChange() {
    if (!selected) {
      return
    }

    setSubmitting(true)
    setModalError(null)

    try {
      const response = await updateQuoteStatus(selected.id, statusDraft)
      setSelected(response.data)
      setQuotes((current) => current.map((quote) => (quote.id === response.data.id ? response.data : quote)))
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

  const rows: Row[] = quotes.map((quote) => ({
    key: quote.id,
    cells: [
      quote.reference,
      quote.customer_name,
      quote.customer_phone,
      excerpt(quote.project_description),
      {
        value: quote.status,
        text: QUOTE_STATUS_MAP.label[quote.status] ?? quote.status,
        node: <StatusBadge status={quote.status} map={QUOTE_STATUS_MAP} />,
      },
      dateCell(quote.created_at, true),
      {
        value: '',
        node: <ActionIcon icon="eye" label="Voir le devis" onClick={() => openDetails(quote)} />,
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
                ? 'border-accent-500 bg-accent-500 text-white'
                : 'border-border bg-background text-brand-700'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <DataTable columns={COLUMNS} rows={rows} loading={loading} paginate={false} emptyMessage="Aucun devis." />

      <div className="mt-3 flex items-center justify-between text-sm text-brand-700">
        <span>
          Page {meta.current_page} / {meta.last_page} ({meta.total} devis)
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
        title={selected ? `Devis ${selected.reference}` : 'Devis'}
        size="lg"
        footer={
          selected && (
            <>
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Fermer
              </Button>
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

            <div>
              <p className="font-medium text-brand-900">{selected.customer_name}</p>
              <p className="text-brand-700">{selected.customer_phone}</p>
            </div>

            <div>
              <p className="font-medium text-brand-900">Description du projet</p>
              <p className="whitespace-pre-wrap text-brand-700">{selected.project_description}</p>
            </div>

            {selected.desired_items && (
              <div>
                <p className="font-medium text-brand-900">Produits souhaités</p>
                <p className="whitespace-pre-wrap text-brand-700">{selected.desired_items}</p>
              </div>
            )}

            <div className="flex items-center justify-end border-t border-border pt-3">
              <label className="flex items-center gap-2">
                Statut
                <select
                  value={statusDraft}
                  onChange={(event) => setStatusDraft(event.target.value as QuoteStatus)}
                  className="rounded-md border border-border bg-background px-2 py-1"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {QUOTE_STATUS_MAP.label[status]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
