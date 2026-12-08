'use client'

import { SearchSelect } from '@/components/ui/SearchSelect'
import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Pager } from '@/components/ui/Pager'
import { formatFcfa } from '@/lib/currency'
import { pageWindow } from '@/lib/table/table'
import { moneyCell } from '@/lib/table/cells'
import { ApiError } from '@/lib/apiClient'
import { ProductImportModal } from './ProductImportModal'
import { MultiImageField } from '@/features/media/MultiImageField'
import { createProduct, deleteProduct, DEFAULT_PRODUCT_PAGE_SIZE, fetchCategories, fetchProducts, PRODUCT_PAGE_SIZES, updateProduct } from './api'
import type { Category, Product, ProductFormValues, VariantFormValues } from './types'

type ViewMode = 'list' | 'grid'

const VIEW_KEY = 'mm-products-view'

const VIEWS: { mode: ViewMode; label: string }[] = [
  { mode: 'list', label: 'Vue liste' },
  { mode: 'grid', label: 'Vue grille' },
]

const VIEW_EVENT = 'mm-products-view-change'

function subscribeToView(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(VIEW_EVENT, callback)

  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(VIEW_EVENT, callback)
  }
}

function readView(): ViewMode {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'list'
  } catch {
    return 'list'
  }
}

function changeView(mode: ViewMode) {
  try {
    window.localStorage.setItem(VIEW_KEY, mode)
  } catch {
    // The choice just isn't remembered.
  }
  window.dispatchEvent(new Event(VIEW_EVENT))
}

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
    option_name: '',
    images: [],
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
    option_name: product.option_name ?? '',
    images: product.images ?? (product.image_path ? [product.image_path] : []),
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
  const [total, setTotal] = useState(0)
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PRODUCT_PAGE_SIZE)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductFormValues>(emptyForm())
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [gridQuery, setGridQuery] = useState('')
  const [importOpen, setImportOpen] = useState(false)

  const view = useSyncExternalStore(subscribeToView, readView, () => 'list' as ViewMode)

  async function load(targetPage: number) {
    const response = await fetchProducts(targetPage, pageSize)
    setProducts(response.data)
    setLastPage(response.meta.last_page)
    setTotal(response.meta.total)
    setLoading(false)
  }

  useEffect(() => {
    let cancelled = false
    void fetchProducts(page, pageSize).then((response) => {
      if (cancelled) {
        return
      }
      setProducts(response.data)
      setLastPage(response.meta.last_page)
      setTotal(response.meta.total)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [page, pageSize])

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

  function variantInputClass(index: number, field: string): string {
    const invalid = fieldErrors[`variants.${index}.${field}`] !== undefined
    return `rounded-full border px-3 py-1.5 text-sm ${invalid ? 'border-red-500' : 'border-accent-500'}`
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)

    const clientErrors = validateProductForm(form)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError('Certains champs obligatoires sont manquants ou invalides. Corrigez-les ci-dessous.')
      return
    }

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

  const needle = gridQuery.trim().toLowerCase()
  const visibleProducts = needle
    ? products.filter((product) => `${product.name} ${product.category.name}`.toLowerCase().includes(needle))
    : products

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
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            Importer
          </Button>
          <Button onClick={openCreate}>Nouveau produit</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Mode d'affichage" className="inline-flex rounded-full border border-accent-500 p-0.5">
          {VIEWS.map((option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={view === option.mode}
              aria-label={option.label}
              title={option.label}
              onClick={() => changeView(option.mode)}
              className={`grid h-8 w-10 place-items-center rounded-full transition-colors ${
                view === option.mode ? 'bg-accent-500 text-white' : 'text-brand-700 hover:bg-accent-soft hover:text-accent-600'
              }`}
            >
              <Icon name={option.mode} className="h-4 w-4" />
            </button>
          ))}
        </div>

        {view === 'grid' && (
          <label className="relative flex w-full items-center text-sm sm:w-72">
            <Icon name="search" className="pointer-events-none absolute left-4 h-4 w-4 text-brand-700" />
            <span className="sr-only">Rechercher un produit</span>
            <input
              type="search"
              value={gridQuery}
              onChange={(event) => setGridQuery(event.target.value)}
              placeholder="Rechercher…"
              className="w-full rounded-full border border-accent-500 bg-background py-2 pl-10 pr-4 text-sm"
            />
          </label>
        )}
      </div>

      {view === 'list' ? (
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
      ) : (
        <ProductGrid
          products={visibleProducts}
          loading={loading}
          searching={gridQuery.trim() !== ''}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      )}

      <Pager
        total={total}
        size={pageSize}
        sizes={PRODUCT_PAGE_SIZES}
        window={{ ...pageWindow(total, pageSize, page), page, pages: lastPage }}
        onSize={(size) => setPageSize(size === 'all' ? DEFAULT_PRODUCT_PAGE_SIZE : size)}
        onPage={setPage}
      />

      <ProductImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void load(1).then(() => setPage(1))}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le produit' : 'Nouveau produit'}
        size="xl"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" form="product-form" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="product-category" className="text-sm font-medium">
                Catégorie
              </label>
              <SearchSelect
                id="product-category"
                required
                placeholder="Choisir une catégorie…"
                value={form.category_id ?? ''}
                onChange={(value) => setForm({ ...form, category_id: value })}
                options={categories.map((category) => ({ value: category.id, label: category.name }))}
              />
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
                className="rounded-full border border-accent-500 px-4 py-2"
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
                className="rounded-full border border-accent-500 px-4 py-2"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-image" className="text-sm font-medium">
              Images
            </label>
            <MultiImageField id="product-image" value={form.images} onChange={(images) => setForm({ ...form, images })} />
            {fieldErrors.images?.map((message) => (
              <p key={message} className="text-sm text-red-700">
                {message}
              </p>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="product-description" className="text-sm font-medium">
              Description
            </label>
            <textarea
              id="product-description"
              placeholder="Décrivez le produit : usage, caractéristiques…"
              rows={2}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="flex flex-col gap-1">
              <label htmlFor="product-option-name" className="text-sm font-medium">
                Nom de l&apos;option des variantes
              </label>
              <input
                id="product-option-name"
                placeholder="Ex. : Pointure, Taille, Couleur…"
                value={form.option_name}
                onChange={(event) => setForm({ ...form, option_name: event.target.value })}
                className="rounded-full border border-accent-500 px-4 py-2"
              />
              <p className="text-xs text-brand-700">
                Chaque variante ci-dessous sera proposée au client comme une valeur de cette option (ex. 38, 40, 41).
              </p>
            </div>
            <div className="flex items-center gap-6 sm:pt-6">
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
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-brand-900">Variantes</h3>
              <Button type="button" variant="secondary" size="sm" onClick={addVariantRow}>
                Ajouter une variante
              </Button>
            </div>
            <p className="text-xs text-brand-700">
              Au moins une variante est obligatoire : c&apos;est elle qui porte le prix et le stock du produit.
            </p>
            {fieldErrors.variants?.map((message) => (
              <p key={message} className="text-sm text-red-700">
                {message}
              </p>
            ))}

            {form.variants.map((variant, index) => (
              <div key={variant.id ?? `new-${index}`} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1fr)_auto_auto] sm:items-center">
                <input
                  aria-label={`Libellé variante ${index + 1}`}
                  placeholder="Libellé (ex: Ø12 - barre 12 m)"
                  required
                  value={variant.label}
                  onChange={(event) => updateVariantRow(index, { label: event.target.value })}
                  className={variantInputClass(index, 'label')}
                />
                <input
                  aria-label={`SKU variante ${index + 1}`}
                  placeholder="SKU (auto)"
                  title="Référence unique, générée automatiquement si vide"
                  value={variant.sku}
                  onChange={(event) => updateVariantRow(index, { sku: event.target.value })}
                  className={variantInputClass(index, 'sku')}
                />
                <input
                  aria-label={`Unité variante ${index + 1}`}
                  placeholder="Unité"
                  required
                  value={variant.unit}
                  onChange={(event) => updateVariantRow(index, { unit: event.target.value })}
                  className={variantInputClass(index, 'unit')}
                />
                <input
                  aria-label={`Prix variante ${index + 1}`}
                  placeholder="Prix (min. 1000)"
                  title="Prix en XOF, minimum 1000"
                  type="number"
                  min={1000}
                  required
                  value={variant.price === 0 ? '' : variant.price}
                  onChange={(event) => updateVariantRow(index, { price: Number(event.target.value) })}
                  className={variantInputClass(index, 'price')}
                />
                <input
                  aria-label={`Stock variante ${index + 1}`}
                  placeholder="Stock"
                  title="Quantité disponible"
                  type="number"
                  min={0}
                  value={variant.stock_quantity === 0 ? '' : variant.stock_quantity}
                  onChange={(event) => updateVariantRow(index, { stock_quantity: Number(event.target.value) })}
                  className={variantInputClass(index, 'stock_quantity')}
                />
                <input
                  aria-label={`Prix barré variante ${index + 1}`}
                  placeholder="Prix barré"
                  title="Ancien prix en XOF (facultatif, minimum 1000)"
                  type="number"
                  min={1000}
                  value={variant.compare_at_price ?? ''}
                  onChange={(event) =>
                    updateVariantRow(index, {
                      compare_at_price: event.target.value === '' ? null : Number(event.target.value),
                    })
                  }
                  className={variantInputClass(index, 'compare_at_price')}
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={variant.is_active}
                    onChange={(event) => updateVariantRow(index, { is_active: event.target.checked })}
                  />
                  Active
                </label>
                {Object.entries(fieldErrors)
                  .filter(([key]) => key.startsWith(`variants.${index}.`))
                  .flatMap(([, messages]) => messages)
                  .map((message) => (
                    <p key={message} className="text-sm text-red-700 sm:col-span-full">
                      {message}
                    </p>
                  ))}
                <div className="flex items-center justify-end">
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
        </form>
      </Modal>
    </div>
  )
}

const MIN_PRICE = 1000

/** Client-side checks; each message names the missing field and says what it is used for. */
function validateProductForm(form: ProductFormValues): Record<string, string[]> {
  const errors: Record<string, string[]> = {}

  if (!form.category_id) {
    errors.category_id = ['Catégorie manquante : elle sert à classer le produit dans le catalogue de la boutique.']
  }
  if (form.name.trim() === '') {
    errors.name = ["Nom manquant : il est affiché aux clients et sert à générer l'adresse (slug) du produit."]
  }

  if (form.variants.length === 0) {
    errors.variants = ['Ajoutez au moins une variante : le prix et le stock sont définis par variante.']
  }

  form.variants.forEach((variant, index) => {
    const key = (field: string) => `variants.${index}.${field}`

    if (variant.label.trim() === '') {
      errors[key('label')] = ['Libellé manquant : il identifie la variante auprès du client (ex. Ø12 - barre 12 m).']
    }
    if (variant.unit.trim() === '') {
      errors[key('unit')] = ['Unité manquante : précise comment la variante est vendue (ex. barre, sac, pièce).']
    }
    if (!Number.isFinite(variant.price) || variant.price < MIN_PRICE) {
      errors[key('price')] = [`Prix manquant ou trop bas : c'est le prix de vente affiché au client (minimum ${MIN_PRICE} XOF).`]
    }
    if (variant.compare_at_price !== null && variant.compare_at_price < MIN_PRICE) {
      errors[key('compare_at_price')] = [
        `Prix barré invalide : ancien prix affiché pour montrer une promotion (minimum ${MIN_PRICE} XOF, ou laissez vide).`,
      ]
    }
    if (variant.stock_quantity < 0) {
      errors[key('stock_quantity')] = ['Stock invalide : la quantité disponible ne peut pas être négative.']
    }
  })

  return errors
}

interface ProductGridProps {
  products: Product[]
  loading: boolean
  searching: boolean
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

/** Card view of the catalogue: image, price, stock and quick actions. */
function ProductGrid({ products, loading, searching, onEdit, onDelete }: ProductGridProps) {
  if (loading) {
    return (
      <p role="status" className="rounded-xl border border-border bg-background px-4 py-10 text-center text-sm text-brand-700">
        Chargement…
      </p>
    )
  }

  if (products.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-background px-4 py-10 text-center text-sm text-brand-700">
        {searching ? 'Aucun résultat pour cette recherche.' : 'Aucun produit.'}
      </p>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => {
        const stock = product.variants.reduce((total, variant) => total + variant.stock_quantity, 0)

        return (
          <li
            key={product.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-md"
          >
            <div className="relative aspect-[4/3] bg-surface">
              {product.image_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image_path} alt="" className="h-full w-full object-cover" />
              ) : (
                <div aria-hidden className="flex h-full w-full items-center justify-center text-4xl">
                  📦
                </div>
              )}
              {product.images.length > 1 && (
                <Badge tone="neutral" className="absolute bottom-3 right-3 bg-background">
                  {product.images.length} photos
                </Badge>
              )}
              <div className="absolute left-3 top-3 flex gap-1.5">
                {product.has_discount && (
                  <Badge tone="accent" className="bg-background">
                    Promo
                  </Badge>
                )}
                {!product.is_active && (
                  <Badge tone="neutral" className="bg-background">
                    Masqué
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-1 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">{product.category.name}</p>
              <p className="line-clamp-2 text-sm font-semibold text-brand-900">{product.name}</p>
              <p className="mt-1 text-base font-bold text-brand-900">
                {product.price_from !== null ? (
                  <>
                    <span className="text-xs font-normal text-brand-700">À partir de </span>
                    {formatFcfa(product.price_from)}
                  </>
                ) : (
                  '-'
                )}
              </p>
              <p className="text-xs text-brand-700">
                {product.variants.length} variante{product.variants.length > 1 ? 's' : ''} · {stock} en stock
              </p>
            </div>

            <div className="flex items-center justify-end gap-1 border-t border-border bg-surface px-3 py-2">
              <ActionIcon icon="pencil" label={`Modifier ${product.name}`} onClick={() => onEdit(product)} />
              <ActionIcon icon="trash" label={`Supprimer ${product.name}`} tone="danger" onClick={() => onDelete(product)} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
