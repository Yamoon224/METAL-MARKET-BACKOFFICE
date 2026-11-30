export interface Category {
  id: string
  name: string
  slug: string
  icon: string | null
  sort_order: number
  is_active: boolean
}

export interface CategoryPayload {
  name: string
  slug?: string
  icon?: string | null
  sort_order?: number
  is_active?: boolean
}

export interface ProductVariant {
  id: string
  label: string
  sku: string
  unit: string
  price: number
  compare_at_price: number | null
  effective_price: number
  discount_percent: number | null
  stock_quantity: number
  is_active: boolean
}

export interface Product {
  id: string
  name: string
  slug: string
  description: string | null
  image_path: string | null
  /** Ordered gallery; the first image is the cover (`image_path`). */
  images: string[]
  is_featured: boolean
  is_active: boolean
  category: Category
  price_from: number | null
  has_discount: boolean
  variants: ProductVariant[]
}

export interface VariantFormValues {
  id?: string
  label: string
  sku: string
  unit: string
  price: number
  compare_at_price: number | null
  stock_quantity: number
  is_active: boolean
}

export interface ProductFormValues {
  category_id: string | null
  name: string
  slug: string
  description: string
  images: string[]
  is_featured: boolean
  is_active: boolean
  variants: VariantFormValues[]
}

export interface Paginated<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    total: number
  }
}
