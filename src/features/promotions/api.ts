import { adminApiFetch } from '@/lib/adminApiClient'
import type { Banner, BannerPayload, FlashSale, FlashSalePayload, Paginated, VariantOption } from './types'

export async function fetchBanners(): Promise<Banner[]> {
  const { data } = await adminApiFetch<{ data: Banner[] }>('/banners')
  return data
}

export async function createBanner(payload: BannerPayload): Promise<Banner> {
  const { data } = await adminApiFetch<{ data: Banner }>('/banners', { method: 'POST', body: payload })
  return data
}

export async function updateBanner(id: number, payload: Partial<BannerPayload>): Promise<Banner> {
  const { data } = await adminApiFetch<{ data: Banner }>(`/banners/${id}`, { method: 'PUT', body: payload })
  return data
}

export async function deleteBanner(id: number): Promise<void> {
  await adminApiFetch(`/banners/${id}`, { method: 'DELETE' })
}

export async function fetchFlashSales(page = 1): Promise<Paginated<FlashSale>> {
  return adminApiFetch<Paginated<FlashSale>>(`/flash-sales?page=${page}`)
}

export async function createFlashSale(payload: FlashSalePayload): Promise<FlashSale> {
  const { data } = await adminApiFetch<{ data: FlashSale }>('/flash-sales', { method: 'POST', body: payload })
  return data
}

export async function updateFlashSale(id: number, payload: Partial<FlashSalePayload>): Promise<FlashSale> {
  const { data } = await adminApiFetch<{ data: FlashSale }>(`/flash-sales/${id}`, { method: 'PUT', body: payload })
  return data
}

export async function deleteFlashSale(id: number): Promise<void> {
  await adminApiFetch(`/flash-sales/${id}`, { method: 'DELETE' })
}

interface AdminProductVariant {
  id: number
  label: string
}

interface AdminProduct {
  id: number
  name: string
  variants: AdminProductVariant[]
}

interface AdminProductsPage {
  data: AdminProduct[]
  meta: { current_page: number; last_page: number }
}

const MAX_VARIANT_PAGES = 5

/**
 * Flattens every variant across the (paginated) product catalog into pickable
 * options. No dedicated "list all variants" endpoint exists yet, so this
 * walks a handful of product pages — fine for a small-to-medium catalog, but
 * a catalog large enough to exceed MAX_VARIANT_PAGES * page-size would need a
 * real endpoint instead of this workaround.
 */
export async function fetchVariantOptions(): Promise<VariantOption[]> {
  const options: VariantOption[] = []
  let page = 1
  let lastPage = 1

  do {
    const result = await adminApiFetch<AdminProductsPage>(`/products?page=${page}`)
    for (const product of result.data) {
      for (const variant of product.variants) {
        options.push({ id: variant.id, label: variant.label, productName: product.name })
      }
    }
    lastPage = result.meta.last_page
    page += 1
  } while (page <= lastPage && page <= MAX_VARIANT_PAGES)

  return options
}
