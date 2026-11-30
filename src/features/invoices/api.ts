import { adminApiFetch } from '@/lib/adminApiClient'
import { DEFAULT_INVOICE_PAGE_SIZE, type InvoiceDetail, type PaginatedInvoices } from './types'

export async function fetchInvoices(page = 1, perPage: number = DEFAULT_INVOICE_PAGE_SIZE): Promise<PaginatedInvoices> {
  return adminApiFetch<PaginatedInvoices>(`/invoices?page=${page}&per_page=${perPage}`)
}

export async function fetchInvoice(id: number): Promise<InvoiceDetail> {
  return adminApiFetch<InvoiceDetail>(`/invoices/${id}`)
}

/** Generates the invoice of an order; calling it again returns the existing one. */
export async function generateInvoice(orderId: number): Promise<InvoiceDetail> {
  return adminApiFetch<InvoiceDetail>(`/orders/${orderId}/invoice`, { method: 'POST' })
}
