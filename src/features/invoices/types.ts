import type { Order, PaginationMeta } from '@/features/orders/types'

export interface Invoice {
  id: number
  /** Sequential per year: FA-2026-0001. */
  number: string
  /** YYYY-MM-DD */
  issued_on: string
  order: Order
}

/** Issuer block printed at the top of the invoice (from the site settings). */
export interface InvoiceSeller {
  name: string
  phone: string | null
  address: string | null
}

export interface InvoiceDetail {
  data: Invoice
  seller: InvoiceSeller
}

export interface PaginatedInvoices {
  data: Invoice[]
  meta: PaginationMeta
}

/** Page sizes offered in the invoice list (must match the API's allowed `per_page`). */
export const INVOICE_PAGE_SIZES = [10, 20, 50] as const
export const DEFAULT_INVOICE_PAGE_SIZE = 20

/** Mention printed at the bottom of every invoice. */
export const INVOICE_PROVIDER_MENTION = 'Fourni par Metal Market'
