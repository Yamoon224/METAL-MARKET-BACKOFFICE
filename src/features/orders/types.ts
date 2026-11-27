export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled'

export interface OrderItem {
  id: number
  product_variant_id: number | null
  product_name: string
  variant_label: string
  unit_price: number
  quantity: number
  line_total: number
}

export interface Order {
  id: number
  reference: string
  customer_name: string
  customer_phone: string
  delivery_address: string
  commune: string | null
  notes: string | null
  status: OrderStatus
  payment_method: string
  subtotal: number
  total: number
  items: OrderItem[]
  created_at: string
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  total: number
}

export interface PaginatedOrders {
  data: Order[]
  meta: PaginationMeta
}
