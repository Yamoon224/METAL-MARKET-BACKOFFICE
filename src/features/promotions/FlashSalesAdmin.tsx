'use client'

import { SearchSelect } from '@/components/ui/SearchSelect'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable, type Column, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ApiError } from '@/lib/apiClient'
import { dateCell } from '@/lib/table/cells'
import {
  createFlashSale,
  deleteFlashSale,
  fetchFlashSales,
  fetchVariantOptions,
  updateFlashSale,
} from './api'
import type { FlashSale, FlashSaleItem, FlashSalePayload } from './types'

const COLUMNS: Column[] = [
  { header: 'Nom' },
  { header: 'Début', type: 'date' },
  { header: 'Fin', type: 'date' },
  { header: 'Articles', type: 'number', align: 'right' },
  { header: 'Statut' },
  { header: 'Actions', actions: true },
]

interface ItemRow {
  id?: number
  product_variant_id: number | ''
  sale_price: number | ''
}

interface FormState {
  name: string
  starts_at: string
  ends_at: string
  is_active: boolean
  items: ItemRow[]
}

const EMPTY_FORM: FormState = { name: '', starts_at: '', ends_at: '', is_active: true, items: [] }

/** "2026-11-27T10:05:00.000000Z" -> "2026-11-27T10:05" for a <input type="datetime-local">. */
function toLocalInput(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function toIso(localInput: string): string {
  return localInput ? new Date(localInput).toISOString() : ''
}

export function FlashSalesAdmin() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-flash-sales', page],
    queryFn: () => fetchFlashSales(page),
  })
  const { data: variantOptions = [] } = useQuery({
    queryKey: ['admin-variant-options'],
    queryFn: fetchVariantOptions,
  })

  const flashSales = data?.data ?? []
  const meta = data?.meta

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<FlashSale | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-flash-sales'] })

  const createMutation = useMutation({ mutationFn: (payload: FlashSalePayload) => createFlashSale(payload), onSuccess: invalidate })
  const updateMutation = useMutation({
    mutationFn: (vars: { id: number; payload: Partial<FlashSalePayload> }) => updateFlashSale(vars.id, vars.payload),
    onSuccess: invalidate,
  })
  const deleteMutation = useMutation({ mutationFn: (id: number) => deleteFlashSale(id), onSuccess: invalidate })

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(flashSale: FlashSale) {
    setEditing(flashSale)
    setForm({
      name: flashSale.name,
      starts_at: toLocalInput(flashSale.starts_at),
      ends_at: toLocalInput(flashSale.ends_at),
      is_active: flashSale.is_active,
      items: flashSale.items.map((item) => ({
        id: item.id,
        product_variant_id: item.product_variant_id,
        sale_price: item.sale_price,
      })),
    })
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function addItemRow() {
    setForm((f) => ({ ...f, items: [...f.items, { product_variant_id: '', sale_price: '' }] }))
  }

  function removeItemRow(index: number) {
    setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== index) }))
  }

  function updateItemRow(index: number, patch: Partial<ItemRow>) {
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }))
  }

  function buildPayload(): FlashSalePayload {
    const items: FlashSaleItem[] = form.items
      .filter((item) => item.product_variant_id !== '' && item.sale_price !== '')
      .map((item) => ({
        ...(item.id ? { id: item.id } : {}),
        product_variant_id: Number(item.product_variant_id),
        sale_price: Number(item.sale_price),
      }))

    return {
      name: form.name,
      starts_at: toIso(form.starts_at),
      ends_at: toIso(form.ends_at),
      is_active: form.is_active,
      items,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)

    const payload = buildPayload()

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload })
      } else {
        await createMutation.mutateAsync(payload)
      }
      setModalOpen(false)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 422 && error.body.errors) {
          setFieldErrors(error.body.errors)
        } else {
          setFormError(error.body.message)
        }
      } else {
        setFormError('Une erreur est survenue. Réessayez.')
      }
    }
  }

  async function handleDelete(flashSale: FlashSale) {
    if (!window.confirm(`Supprimer la vente flash « ${flashSale.name} » ?`)) {
      return
    }

    setDeletingId(flashSale.id)
    try {
      await deleteMutation.mutateAsync(flashSale.id)
    } finally {
      setDeletingId(null)
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const rows: Row[] = flashSales.map((flashSale) => ({
    key: flashSale.id,
    cells: [
      flashSale.name,
      dateCell(flashSale.starts_at, true),
      dateCell(flashSale.ends_at, true),
      flashSale.items.length,
      {
        value: flashSale.is_active ? 1 : 0,
        node: <Badge tone={flashSale.is_active ? 'success' : 'neutral'}>{flashSale.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      {
        value: '',
        node: (
          <div className="flex justify-end gap-1">
            <ActionIcon icon="pencil" label="Modifier" onClick={() => openEdit(flashSale)} />
            <ActionIcon
              icon="trash"
              label="Supprimer"
              tone="danger"
              disabled={deletingId === flashSale.id}
              onClick={() => handleDelete(flashSale)}
            />
          </div>
        ),
      },
    ],
  }))

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-brand-900">Ventes flash</h1>
        <Button onClick={openCreate}>Nouvelle vente flash</Button>
      </div>

      <DataTable columns={COLUMNS} rows={rows} loading={isLoading} emptyMessage="Aucune vente flash." paginate={false} />

      {meta && meta.last_page > 1 && (
        <nav aria-label="Pagination" className="mt-3 flex items-center gap-2 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-full border border-border px-3.5 py-1.5 disabled:opacity-40"
          >
            Précédent
          </button>
          <span>
            Page {meta.current_page} / {meta.last_page}
          </span>
          <button
            type="button"
            disabled={page >= meta.last_page}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-border px-3.5 py-1.5 disabled:opacity-40"
          >
            Suivant
          </button>
        </nav>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier la vente flash' : 'Nouvelle vente flash'}
        size="lg"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" form="flash-sale-form" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </>
        }
      >
        <form id="flash-sale-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <Field label="Nom" error={fieldErrors.name}>
            <input
              required
              value={form.name}
              placeholder="ex. Ventes flash du week-end"
              onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Début" error={fieldErrors.starts_at}>
              <input
                type="datetime-local"
                required
                value={form.starts_at}
                onChange={(event) => setForm((f) => ({ ...f, starts_at: event.target.value }))}
                className="rounded-full border border-accent-500 px-4 py-2"
              />
            </Field>

            <Field label="Fin" error={fieldErrors.ends_at}>
              <input
                type="datetime-local"
                required
                value={form.ends_at}
                onChange={(event) => setForm((f) => ({ ...f, ends_at: event.target.value }))}
                className="rounded-full border border-accent-500 px-4 py-2"
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => setForm((f) => ({ ...f, is_active: event.target.checked }))}
            />
            Active
          </label>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">Articles en promotion</span>
              <Button type="button" variant="secondary" size="sm" onClick={addItemRow}>
                Ajouter un article
              </Button>
            </div>
            {fieldErrors.items?.map((message) => (
              <p key={message} className="text-sm text-red-700">
                {message}
              </p>
            ))}

            <div className="flex flex-col gap-2">
              {form.items.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <SearchSelect
                      required
                      aria-label={`Variante ${index + 1}`}
                      placeholder="Choisir une variante…"
                      searchPlaceholder="Rechercher un produit…"
                      value={item.product_variant_id ? String(item.product_variant_id) : ''}
                      onChange={(value) => updateItemRow(index, { product_variant_id: Number(value) })}
                      options={variantOptions.map((option) => ({
                        value: String(option.id),
                        label: `${option.productName} - ${option.label}`,
                      }))}
                    />
                  </div>
                  <input
                    type="number"
                    required
                    placeholder="Prix promo"
                    value={item.sale_price}
                    onChange={(event) => updateItemRow(index, { sale_price: Number(event.target.value) })}
                    className="w-32 rounded-full border border-accent-500 px-4 py-2"
                  />
                  <ActionIcon icon="trash" label="Retirer" tone="danger" onClick={() => removeItemRow(index)} />
                </div>
              ))}
              {form.items.length === 0 && <p className="text-sm text-brand-700">Aucun article pour l’instant.</p>}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string[]; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1 text-sm font-medium">
        <span>{label}</span>
        {children}
      </label>
      {error?.map((message) => (
        <p key={message} className="text-sm text-red-700">
          {message}
        </p>
      ))}
    </div>
  )
}
