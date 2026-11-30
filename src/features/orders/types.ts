export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled'

export interface OrderItem {
  id: string
  product_variant_id: string | null
  product_name: string
  variant_label: string
  unit_price: number
  quantity: number
  line_total: number
}

export interface Order {
  id: string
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
