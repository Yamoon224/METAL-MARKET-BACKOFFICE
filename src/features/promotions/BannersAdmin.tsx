'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable, type Column, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ApiError } from '@/lib/apiClient'
import { ImageUploadField } from '@/features/media/ImageUploadField'
import { createBanner, deleteBanner, fetchBanners, updateBanner } from './api'
import type { Banner, BannerPayload } from './types'

const COLUMNS: Column[] = [
  { header: 'Titre' },
  { header: 'Sous-titre' },
  { header: 'Promo' },
  { header: 'Ordre', type: 'number', align: 'right' },
  { header: 'Statut' },
  { header: 'Actions', actions: true },
]

const EMPTY_FORM: BannerPayload = {
  title: '',
  subtitle: '',
  discount_label: '',
  image_path: '',
  cta_label: '',
  cta_link: '',
  sort_order: 0,
  is_active: true,
}

export function BannersAdmin() {
  const queryClient = useQueryClient()
  const { data: banners = [], isLoading } = useQuery({ queryKey: ['admin-banners'], queryFn: fetchBanners })

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Banner | null>(null)
  const [form, setForm] = useState<BannerPayload>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-banners'] })

  const createMutation = useMutation({ mutationFn: (payload: BannerPayload) => createBanner(payload), onSuccess: invalidate })
  const updateMutation = useMutation({
    mutationFn: (vars: { id: number; payload: Partial<BannerPayload> }) => updateBanner(vars.id, vars.payload),
    onSuccess: invalidate,
  })
  const deleteMutation = useMutation({ mutationFn: (id: number) => deleteBanner(id), onSuccess: invalidate })

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(banner: Banner) {
    setEditing(banner)
    setForm({
      title: banner.title,
      subtitle: banner.subtitle ?? '',
      discount_label: banner.discount_label ?? '',
      image_path: banner.image_path ?? '',
      cta_label: banner.cta_label ?? '',
      cta_link: banner.cta_link ?? '',
      sort_order: banner.sort_order,
      is_active: banner.is_active,
    })
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload: form })
      } else {
        await createMutation.mutateAsync(form)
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

  async function handleDelete(banner: Banner) {
    if (!window.confirm(`Supprimer la bannière « ${banner.title} » ?`)) {
      return
    }

    setDeletingId(banner.id)
    try {
      await deleteMutation.mutateAsync(banner.id)
    } finally {
      setDeletingId(null)
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const rows: Row[] = banners.map((banner) => ({
    key: banner.id,
    cells: [
      banner.title,
      banner.subtitle ?? '',
      banner.discount_label ? { value: banner.discount_label, node: <Badge tone="accent">{banner.discount_label}</Badge> } : '',
      banner.sort_order,
      {
        value: banner.is_active ? 1 : 0,
        node: <Badge tone={banner.is_active ? 'success' : 'neutral'}>{banner.is_active ? 'Active' : 'Inactive'}</Badge>,
      },
      {
        value: '',
        node: (
          <div className="flex justify-end gap-1">
            <ActionIcon icon="pencil" label="Modifier" onClick={() => openEdit(banner)} />
            <ActionIcon
              icon="trash"
              label="Supprimer"
              tone="danger"
              disabled={deletingId === banner.id}
              onClick={() => handleDelete(banner)}
            />
          </div>
        ),
      },
    ],
  }))

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-brand-900">Bannières</h1>
        <Button onClick={openCreate}>Nouvelle bannière</Button>
      </div>

      <DataTable columns={COLUMNS} rows={rows} loading={isLoading} emptyMessage="Aucune bannière." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier la bannière' : 'Nouvelle bannière'}
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" form="banner-form" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </>
        }
      >
        <form id="banner-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <Field label="Titre" error={fieldErrors.title}>
            <input
              required
              value={form.title}
              placeholder="ex. Fer à béton du Ø 8 au Ø 16"
              onChange={(event) => setForm((f) => ({ ...f, title: event.target.value }))}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </Field>

          <Field label="Sous-titre" error={fieldErrors.subtitle}>
            <input
              value={form.subtitle ?? ''}
              placeholder="ex. Barres de 12 m livrées sur votre chantier"
              onChange={(event) => setForm((f) => ({ ...f, subtitle: event.target.value }))}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </Field>

          <Field label="Étiquette de promo (ex. -15%)" error={fieldErrors.discount_label}>
            <input
              value={form.discount_label ?? ''}
              placeholder="ex. Jusqu’à -15%"
              onChange={(event) => setForm((f) => ({ ...f, discount_label: event.target.value }))}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </Field>

          <Field label="Image" error={fieldErrors.image_path}>
            <ImageUploadField
              value={form.image_path ?? ''}
              onChange={(url) => setForm((f) => ({ ...f, image_path: url }))}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Texte du bouton" error={fieldErrors.cta_label}>
              <input
                value={form.cta_label ?? ''}
                placeholder="ex. Voir le fer à béton"
                onChange={(event) => setForm((f) => ({ ...f, cta_label: event.target.value }))}
                className="rounded-full border border-accent-500 px-4 py-2"
              />
            </Field>

            <Field label="Lien du bouton" error={fieldErrors.cta_link}>
              <input
                value={form.cta_link ?? ''}
                placeholder="ex. /categories/fer-acier"
                onChange={(event) => setForm((f) => ({ ...f, cta_link: event.target.value }))}
                className="rounded-full border border-accent-500 px-4 py-2"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Ordre d'affichage" error={fieldErrors.sort_order}>
              <input
                type="number"
                value={form.sort_order ?? 0}
                placeholder="ex. 0"
                onChange={(event) => setForm((f) => ({ ...f, sort_order: Number(event.target.value) }))}
                className="rounded-full border border-accent-500 px-4 py-2"
              />
            </Field>

            <label className="mt-6 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active ?? true}
                onChange={(event) => setForm((f) => ({ ...f, is_active: event.target.checked }))}
              />
              Active
            </label>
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
