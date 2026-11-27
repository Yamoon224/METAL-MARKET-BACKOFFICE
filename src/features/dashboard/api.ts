import { adminApiFetch } from '@/lib/adminApiClient'
import type { DashboardStats } from './types'

interface PaginatedResponse {
  meta: { total: number }
}

interface ArrayResponse {
  data: unknown[]
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const [pendingOrders, newQuoteRequests, products, categories] = await Promise.all([
    adminApiFetch<PaginatedResponse>('/orders?status=pending'),
    adminApiFetch<PaginatedResponse>('/quote-requests?status=new'),
    adminApiFetch<PaginatedResponse>('/products'),
    adminApiFetch<ArrayResponse>('/categories'),
  ])

  return {
    pendingOrders: pendingOrders.meta.total,
    newQuoteRequests: newQuoteRequests.meta.total,
    totalProducts: products.meta.total,
    totalCategories: categories.data.length,
  }
}
