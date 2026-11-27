export interface Banner {
  id: number
  title: string
  subtitle: string | null
  discount_label: string | null
  image_path: string | null
  cta_label: string | null
  cta_link: string | null
  sort_order: number
  is_active: boolean
}

export interface BannerPayload {
  title: string
  subtitle?: string | null
  discount_label?: string | null
  image_path?: string | null
  cta_label?: string | null
  cta_link?: string | null
  sort_order?: number
  is_active?: boolean
}

export interface FlashSaleItem {
  id?: number
  product_variant_id: number
  sale_price: number
  variant_label?: string
  unit?: string
  original_price?: number
  discount_percent?: number | null
  product_name?: string
  product_slug?: string
  product_image_path?: string | null
}

export interface FlashSale {
  id: number
  name: string
  starts_at: string
  ends_at: string
  is_active: boolean
  items: FlashSaleItem[]
}

export interface FlashSalePayload {
  name: string
  starts_at: string
  ends_at: string
  is_active?: boolean
  items?: FlashSaleItem[]
}

export interface Paginated<T> {
  data: T[]
  links: unknown
  meta: { current_page: number; last_page: number; total: number }
}

export interface VariantOption {
  id: number
  label: string
  productName: string
}
