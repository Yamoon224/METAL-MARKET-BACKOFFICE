import { adminApiFetch } from '@/lib/adminApiClient'
import type { PaginatedQuoteRequests, QuoteRequest, QuoteStatus } from './types'

export async function fetchQuoteRequests(status: QuoteStatus | 'all', page = 1): Promise<PaginatedQuoteRequests> {
  const params = new URLSearchParams({ page: String(page) })
  if (status !== 'all') {
    params.set('status', status)
  }

  return adminApiFetch<PaginatedQuoteRequests>(`/quote-requests?${params.toString()}`)
}

export async function fetchQuoteRequest(id: number): Promise<{ data: QuoteRequest }> {
  return adminApiFetch<{ data: QuoteRequest }>(`/quote-requests/${id}`)
}

export async function updateQuoteStatus(id: number, status: QuoteStatus): Promise<{ data: QuoteRequest }> {
  return adminApiFetch<{ data: QuoteRequest }>(`/quote-requests/${id}/status`, {
    method: 'PATCH',
    body: { status },
  })
}
