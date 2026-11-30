import { adminApiFetch } from '@/lib/adminApiClient'
import type { Category, CategoryPayload, Paginated, Product, ProductFormValues } from './types'

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await adminApiFetch<{ data: Category[] }>('/categories')
  return data
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  const { data } = await adminApiFetch<{ data: Category }>('/categories', { method: 'POST', body: payload })
  return data
}

export async function updateCategory(id: number, payload: CategoryPayload): Promise<Category> {
  const { data } = await adminApiFetch<{ data: Category }>(`/categories/${id}`, { method: 'PUT', body: payload })
  return data
}

export async function deleteCategory(id: number): Promise<void> {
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
    images: values.images.map((url) => url.trim()).filter((url) => url !== ''),
    is_featured: values.is_featured,
    is_active: values.is_active,
    variants: values.variants.map((variant) => ({
      ...(variant.id !== undefined ? { id: variant.id } : {}),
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

export async function createProduct(values: ProductFormValues): Promise<Product> {
  const { data } = await adminApiFetch<{ data: Product }>('/products', { method: 'POST', body: toProductPayload(values) })
  return data
}

export async function updateProduct(id: number, values: ProductFormValues): Promise<Product> {
  const { data } = await adminApiFetch<{ data: Product }>(`/products/${id}`, { method: 'PUT', body: toProductPayload(values) })
  return data
}

export async function deleteProduct(id: number): Promise<void> {
  await adminApiFetch(`/products/${id}`, { method: 'DELETE' })
}
