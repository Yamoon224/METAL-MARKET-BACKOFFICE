'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { ApiError } from '@/lib/apiClient'
import { createCategory, deleteCategory, fetchCategories, updateCategory } from './api'
import type { Category } from './types'

const EMPTY_FORM = { name: '', slug: '', icon: '', sort_order: '0', is_active: true }

type FormState = typeof EMPTY_FORM

function toFormState(category: Category): FormState {
  return {
    name: category.name,
    slug: category.slug,
    icon: category.icon ?? '',
    sort_order: String(category.sort_order),
    is_active: category.is_active,
  }
}

export function CategoriesAdmin() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function load() {
    setCategories(await fetchCategories())
    setLoading(false)
  }

  useEffect(() => {
    let cancelled = false
    void fetchCategories().then((result) => {
      if (cancelled) {
        return
      }
      setCategories(result)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(category: Category) {
    setEditing(category)
    setForm(toFormState(category))
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    const payload = {
      name: form.name,
      slug: form.slug.trim() === '' ? undefined : form.slug,
      icon: form.icon.trim() === '' ? null : form.icon,
      sort_order: Number(form.sort_order) || 0,
      is_active: form.is_active,
    }

    try {
      if (editing) {
        await updateCategory(editing.id, payload)
      } else {
        await createCategory(payload)
      }

      setModalOpen(false)
      await load()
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
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(category: Category) {
    if (!window.confirm(`Supprimer la catégorie « ${category.name} » ?`)) {
      return
    }

    await deleteCategory(category.id)
    await load()
  }

  const rows: Row[] = categories.map((category) => ({
    key: category.id,
    cells: [
      category.name,
      category.slug,
      category.icon ?? '-',
      category.sort_order,
      {
        value: category.is_active ? 1 : 0,
        node: <Badge tone={category.is_active ? 'success' : 'neutral'}>{category.is_active ? 'Active' : 'Masquée'}</Badge>,
        text: category.is_active ? 'active' : 'masquee',
      },
      {
        value: category.id,
        node: (
          <div className="flex justify-end gap-1">
            <ActionIcon icon="pencil" label="Modifier" onClick={() => openEdit(category)} />
            <ActionIcon icon="trash" label="Supprimer" tone="danger" onClick={() => handleDelete(category)} />
          </div>
        ),
      },
    ],
  }))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-brand-900">Catégories</h1>
        <Button onClick={openCreate}>Nouvelle catégorie</Button>
      </div>

      <DataTable
        loading={loading}
        emptyMessage="Aucune catégorie."
        columns={[
          { header: 'Nom' },
          { header: 'Slug' },
          { header: 'Icône' },
          { header: 'Position', type: 'number', align: 'right' },
          { header: 'Statut' },
          { header: 'Actions', actions: true, align: 'right' },
        ]}
        rows={rows}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" form="category-form" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="category-name" className="text-sm font-medium">
              Nom
            </label>
            <input
              id="category-name"
              placeholder="ex. Fer & acier"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
            {fieldErrors.name?.map((message) => (
              <p key={message} className="text-sm text-red-700">
                {message}
              </p>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="category-slug" className="text-sm font-medium">
              Slug
            </label>
            <input
              id="category-slug"
              placeholder="généré automatiquement si vide"
              value={form.slug}
              onChange={(event) => setForm({ ...form, slug: event.target.value })}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
            {fieldErrors.slug?.map((message) => (
              <p key={message} className="text-sm text-red-700">
                {message}
              </p>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="category-icon" className="text-sm font-medium">
              Icône
            </label>
            <input
              id="category-icon"
              placeholder="ex. 🏗️"
              value={form.icon}
              onChange={(event) => setForm({ ...form, icon: event.target.value })}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="category-sort-order" className="text-sm font-medium">
              Position
            </label>
            <input
              id="category-sort-order"
              placeholder="ex. 1"
              inputMode="numeric"
              value={form.sort_order}
              onChange={(event) => setForm({ ...form, sort_order: event.target.value })}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
            />
            Active
          </label>
        </form>
      </Modal>
    </div>
  )
}
