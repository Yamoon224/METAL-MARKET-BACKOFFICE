'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { moneyCell } from '@/lib/table/cells'
import { ApiError } from '@/lib/apiClient'
import { ImageUploadField } from '@/features/media/ImageUploadField'
import { createProduct, deleteProduct, fetchCategories, fetchProducts, updateProduct } from './api'
import type { Category, Product, ProductFormValues, VariantFormValues } from './types'

const EMPTY_VARIANT: VariantFormValues = {
  label: '',
  sku: '',
  unit: '',
  price: 0,
  compare_at_price: null,
  stock_quantity: 0,
  is_active: true,
}

function emptyForm(): ProductFormValues {
  return {
    category_id: null,
    name: '',
    slug: '',
    description: '',
    image_path: '',
    is_featured: false,
    is_active: true,
    variants: [{ ...EMPTY_VARIANT }],
  }
}

function toFormValues(product: Product): ProductFormValues {
  return {
    category_id: product.category.id,
    name: product.name,
    slug: product.slug,
    description: product.description ?? '',
    image_path: product.image_path ?? '',
    is_featured: product.is_featured,
    is_active: product.is_active,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      label: variant.label,
      sku: variant.sku,
      unit: variant.unit,
      price: variant.price,
      compare_at_price: variant.compare_at_price,
      stock_quantity: variant.stock_quantity,
      is_active: variant.is_active,
    })),
  }
}

export function ProductsAdmin() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductFormValues>(emptyForm())
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function load(targetPage: number) {
    const response = await fetchProducts(targetPage)
    setProducts(response.data)
    setLastPage(response.meta.last_page)
    setLoading(false)
  }

  useEffect(() => {
    let cancelled = false
    void fetchProducts(page).then((response) => {
      if (cancelled) {
        return
      }
      setProducts(response.data)
      setLastPage(response.meta.last_page)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [page])

  useEffect(() => {
    void fetchCategories().then(setCategories)
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm())
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(product: Product) {
    setEditing(product)
    setForm(toFormValues(product))
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function addVariantRow() {
    setForm({ ...form, variants: [...form.variants, { ...EMPTY_VARIANT }] })
  }

  function removeVariantRow(index: number) {
    setForm({ ...form, variants: form.variants.filter((_, i) => i !== index) })
  }

  function updateVariantRow(index: number, patch: Partial<VariantFormValues>) {
    setForm({
      ...form,
      variants: form.variants.map((variant, i) => (i === index ? { ...variant, ...patch } : variant)),
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    try {
      if (editing) {
        await updateProduct(editing.id, form)
      } else {
        await createProduct(form)
      }

      setModalOpen(false)
      await load(page)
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

  async function handleDelete(product: Product) {
    if (!window.confirm(`Supprimer le produit « ${product.name} » ?`)) {
      return
    }

    await deleteProduct(product.id)
    await load(page)
  }

  const rows: Row[] = products.map((product) => ({
    key: product.id,
    cells: [
      {
        value: null,
        node: product.image_path ? (
          <img src={product.image_path} alt="" className="h-10 w-10 rounded-md object-cover" />
        ) : (
          <div aria-hidden className="flex h-10 w-10 items-center justify-center rounded-md bg-surface text-lg">
            📦
          </div>
        ),
      },
      product.name,
      product.category.name,
      product.price_from !== null
        ? moneyCell(product.price_from)
        : { value: 0, node: '-', text: '' },
      {
        value: product.has_discount ? 1 : 0,
        node: product.has_discount ? <Badge tone="accent">Promo</Badge> : '-',
      },
      {
        value: product.is_active ? 1 : 0,
        node: <Badge tone={product.is_active ? 'success' : 'neutral'}>{product.is_active ? 'Actif' : 'Masqué'}</Badge>,
      },
      {
        value: product.id,
        node: (
          <div className="flex justify-end gap-1">
            <ActionIcon icon="pencil" label="Modifier" onClick={() => openEdit(product)} />
            <ActionIcon icon="trash" label="Supprimer" tone="danger" onClick={() => handleDelete(product)} />
          </div>
        ),
      },
    ],
  }))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-brand-900">Produits</h1>
        <Button onClick={openCreate}>Nouveau produit</Button>
      </div>

      <DataTable
        loading={loading}
        paginate={false}
        emptyMessage="Aucun produit."
        columns={[
          { header: '', actions: true },
          { header: 'Nom' },
          { header: 'Catégorie' },
          { header: 'Prix', type: 'number', align: 'right' },
          { header: 'Promo' },
          { header: 'Statut' },
          { header: 'Actions', actions: true, align: 'right' },
        ]}
        rows={rows}
      />

      <nav aria-label="Pagination des produits" className="flex items-center justify-center gap-3 text-sm">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
        >
          Précédent
        </button>
        <span className="text-brand-700">
          Page {page} / {lastPage}
        </span>
        <button
          type="button"
          disabled={page >= lastPage}
          onClick={() => setPage((p) => p + 1)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant
        </button>
      </nav>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le produit' : 'Nouveau produit'}
        size="xl"
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="product-category" className="text-sm font-medium">
                Catégorie
              </label>
              <select
                id="product-category"
                required
                value={form.category_id ?? ''}
                onChange={(event) => setForm({ ...form, category_id: Number(event.target.value) })}
                className="rounded-md border border-border px-3 py-2"
              >
                <option value="" disabled>
                  Choisir…
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {fieldErrors.category_id?.map((message) => (
                <p key={message} className="text-sm text-red-700">
                  {message}
                </p>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="product-name" className="text-sm font-medium">
                Nom
              </label>
              <input
                id="product-name"
                placeholder="ex. Fer à béton HA"
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="rounded-md border border-border px-3 py-2"
              />
              {fieldErrors.name?.map((message) => (
                <p key={message} className="text-sm text-red-700">
                  {message}
                </p>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="product-slug" className="text-sm font-medium">
                Slug
              </label>
              <input
                id="product-slug"
                placeholder="généré automatiquement si vide"
                value={form.slug}
                onChange={(event) => setForm({ ...form, slug: event.target.value })}
                className="rounded-md border border-border px-3 py-2"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="product-image" className="text-sm font-medium">
                Image
              </label>
              <ImageUploadField
                id="product-image"
                value={form.image_path}
                onChange={(url) => setForm({ ...form, image_path: url })}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-description" className="text-sm font-medium">
              Description
            </label>
            <textarea
              id="product-description"
              placeholder="Décrivez le produit : usage, caractéristiques…"
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="rounded-md border border-border px-3 py-2"
            />
          </div>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(event) => setForm({ ...form, is_featured: event.target.checked })}
              />
              Mis en avant
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
              />
              Actif
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-brand-900">Variantes</h3>
              <Button type="button" variant="secondary" size="sm" onClick={addVariantRow}>
                Ajouter une variante
              </Button>
            </div>

            {form.variants.map((variant, index) => (
              <div key={variant.id ?? `new-${index}`} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-6">
                <input
                  aria-label={`Libellé variante ${index + 1}`}
                  placeholder="Libellé (ex: Ø12 — barre 12 m)"
                  required
                  value={variant.label}
                  onChange={(event) => updateVariantRow(index, { label: event.target.value })}
                  className="rounded-md border border-border px-2 py-1.5 text-sm sm:col-span-2"
                />
                <input
                  aria-label={`SKU variante ${index + 1}`}
                  placeholder="SKU"
                  required
                  value={variant.sku}
                  onChange={(event) => updateVariantRow(index, { sku: event.target.value })}
                  className="rounded-md border border-border px-2 py-1.5 text-sm"
                />
                <input
                  aria-label={`Unité variante ${index + 1}`}
                  placeholder="Unité"
                  required
                  value={variant.unit}
                  onChange={(event) => updateVariantRow(index, { unit: event.target.value })}
                  className="rounded-md border border-border px-2 py-1.5 text-sm"
                />
                <input
                  aria-label={`Prix variante ${index + 1}`}
                  placeholder="Prix"
                  type="number"
                  required
                  value={variant.price}
                  onChange={(event) => updateVariantRow(index, { price: Number(event.target.value) })}
                  className="rounded-md border border-border px-2 py-1.5 text-sm"
                />
                <input
                  aria-label={`Stock variante ${index + 1}`}
                  placeholder="Stock"
                  type="number"
                  value={variant.stock_quantity}
                  onChange={(event) => updateVariantRow(index, { stock_quantity: Number(event.target.value) })}
                  className="rounded-md border border-border px-2 py-1.5 text-sm"
                />
                <input
                  aria-label={`Prix barré variante ${index + 1}`}
                  placeholder="Prix barré"
                  type="number"
                  value={variant.compare_at_price ?? ''}
                  onChange={(event) =>
                    updateVariantRow(index, {
                      compare_at_price: event.target.value === '' ? null : Number(event.target.value),
                    })
                  }
                  className="rounded-md border border-border px-2 py-1.5 text-sm"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={variant.is_active}
                    onChange={(event) => updateVariantRow(index, { is_active: event.target.checked })}
                  />
                  Active
                </label>
                <div className="flex items-center justify-end sm:col-span-5">
                  {form.variants.length > 1 && (
                    <ActionIcon
                      icon="trash"
                      label={`Supprimer la variante ${index + 1}`}
                      tone="danger"
                      onClick={() => removeVariantRow(index)}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
