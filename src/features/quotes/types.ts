export type QuoteStatus = 'new' | 'contacted' | 'closed'

export interface QuoteRequest {
  id: number
  reference: string
  customer_name: string
  customer_phone: string
  project_description: string
  desired_items: string | null
  status: QuoteStatus
  created_at: string
}

export interface PaginationMeta {
  current_page: number
  last_page: number
  total: number
}

export interface PaginatedQuoteRequests {
  data: QuoteRequest[]
  meta: PaginationMeta
}
