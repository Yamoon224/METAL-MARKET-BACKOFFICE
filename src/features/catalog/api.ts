import { adminApiFetch } from '@/lib/adminApiClient'
import { ApiError, type ApiErrorBody } from '@/lib/apiClient'
import type { Category, CategoryPayload, Paginated, Product, ProductFormValues, ProductImportReport } from './types'

/** Uploads a CSV / XLSX / SQL file; with `dryRun` the backend only validates and reports. */
export async function importProducts(file: File, dryRun: boolean): Promise<ProductImportReport> {
  const body = new FormData()
  body.append('file', file, file.name)
  body.append('dry_run', dryRun ? '1' : '0')

  const response = await fetch('/api/admin/products/import', { method: 'POST', body, headers: { Accept: 'application/json' } })
  const data = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, data as ApiErrorBody)
  }

  return data as ProductImportReport
}

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await adminApiFetch<{ data: Category[] }>('/categories')
  return data
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  const { data } = await adminApiFetch<{ data: Category }>('/categories', { method: 'POST', body: payload })
  return data
}

export async function updateCategory(id: string, payload: CategoryPayload): Promise<Category> {
  const { data } = await adminApiFetch<{ data: Category }>(`/categories/${id}`, { method: 'PUT', body: payload })
  return data
}

export async function deleteCategory(id: string): Promise<void> {
  await adminApiFetch(`/categories/${id}`, { method: 'DELETE' })
}

/** Page sizes offered in the admin list (4 per row x 3 rows = 12 by default). */
export const PRODUCT_PAGE_SIZES = [12, 24, 48] as const
export const DEFAULT_PRODUCT_PAGE_SIZE = 12

export async function fetchProducts(page = 1, perPage: number = DEFAULT_PRODUCT_PAGE_SIZE): Promise<Paginated<Product>> {
  return adminApiFetch<Paginated<Product>>(`/products?page=${page}&per_page=${perPage}`)
}

/** Shapes the admin product form into the body the backend's sync-variants endpoint expects. */
export function toProductPayload(values: ProductFormValues) {
  return {
    category_id: values.category_id,
    name: values.name,
    slug: values.slug.trim() === '' ? undefined : values.slug,
    description: values.description.trim() === '' ? null : values.description,
    option_name: values.option_name.trim() === '' ? null : values.option_name.trim(),
    images: values.images.map((url) => url.trim()).filter((url) => url !== ''),
    is_featured: values.is_featured,
    is_active: values.is_active,
    variants: values.variants.map((variant) => ({
      ...(variant.id !== undefined ? { id: variant.id } : {}),
      label: variant.label,
      sku: variant.sku.trim() === '' ? undefined : variant.sku.trim(),
      unit: variant.unit,
      price: variant.price,
      compare_at_price: variant.compare_at_price,
      stock_quantity: variant.stock_quantity,
      is_active: variant.is_active,
    })),
  }
}

export async function createProduct(values: ProductFormValues): Promise<Product> {
  const { data } = await adminApiFetch<{ data: Product }>('/products', { method: 'POST', body: toProductPayload(values) })
  return data
}

export async function updateProduct(id: string, values: ProductFormValues): Promise<Product> {
  const { data } = await adminApiFetch<{ data: Product }>(`/products/${id}`, { method: 'PUT', body: toProductPayload(values) })
  return data
}

export async function deleteProduct(id: string): Promise<void> {
  await adminApiFetch(`/products/${id}`, { method: 'DELETE' })
}
