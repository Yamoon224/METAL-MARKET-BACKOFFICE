import { adminApiFetch } from '@/lib/adminApiClient'
import type { Order, OrderStatus, PaginatedOrders } from './types'

export async function fetchOrders(status: OrderStatus | 'all', page = 1): Promise<PaginatedOrders> {
  const params = new URLSearchParams({ page: String(page) })
  if (status !== 'all') {
    params.set('status', status)
  }

  return adminApiFetch<PaginatedOrders>(`/orders?${params.toString()}`)
}

export async function fetchOrder(id: number): Promise<{ data: Order }> {
  return adminApiFetch<{ data: Order }>(`/orders/${id}`)
}

export async function updateOrderStatus(id: number, status: OrderStatus): Promise<{ data: Order }> {
  return adminApiFetch<{ data: Order }>(`/orders/${id}/status`, {
    method: 'PATCH',
    body: { status },
  })
}
