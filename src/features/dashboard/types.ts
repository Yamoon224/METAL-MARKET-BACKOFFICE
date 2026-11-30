export const PERIODS = [7, 30, 90] as const

export type Period = (typeof PERIODS)[number]

/** Custom inclusive date range, both ends as YYYY-MM-DD. */
export interface DateRange {
  from: string
  to: string
}

export type DashboardRange = Period | DateRange

export interface LowStockItem {
  variant_id: number
  product_name: string
  variant_label: string
  stock_quantity: number
}

export interface SalesDay {
  date: string
  orders: number
  revenue: number
}

export interface DashboardData {
  pending_orders: number
  new_quotes: number
  products_count: number
  categories_count: number
  low_stock: LowStockItem[]
  sales_by_day: SalesDay[]
  revenue_total: number
  orders_total: number
  days: number
  from?: string | null
  to?: string | null
}
