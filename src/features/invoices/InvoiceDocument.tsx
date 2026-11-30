'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { formatFcfa } from '@/lib/currency'
import { formatDay } from '@/lib/format'
import { fetchInvoice } from './api'
import { INVOICE_PROVIDER_MENTION, type Invoice, type InvoiceSeller } from './types'

const PAYMENT_LABELS: Record<string, string> = {
  cash_on_delivery: 'Paiement à la livraison',
}

/** The printable invoice itself (no app chrome): issuer, customer, lines, total and the provider mention. */
export function InvoiceSheet({ invoice, seller }: { invoice: Invoice; seller: InvoiceSeller }) {
  const { order } = invoice

  return (
    <article aria-label={`Facture ${invoice.number}`} className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-background p-8 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-border pb-6">
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-500 text-lg font-extrabold text-white">
            MM
          </span>
          <div className="text-sm leading-relaxed text-brand-700">
            <p className="text-lg font-extrabold uppercase tracking-tight text-brand-900">{seller.name}</p>
            {seller.address && <p>{seller.address}</p>}
            {seller.phone && <p>Tél. {seller.phone}</p>}
          </div>
        </div>

        <div className="text-right text-sm leading-relaxed text-brand-700">
          <p className="text-2xl font-extrabold tracking-tight text-accent-600">FACTURE</p>
          <p className="font-semibold text-brand-900">N° {invoice.number}</p>
          <p>Date : {formatDay(invoice.issued_on)}</p>
          <p>Commande : {order.reference}</p>
        </div>
      </header>

      <section className="grid gap-6 py-6 text-sm sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand-700">Facturé à</p>
          <p className="font-semibold text-brand-900">{order.customer_name}</p>
          <p className="text-brand-700">{order.customer_phone}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand-700">Livraison</p>
          <p className="text-brand-700">{order.delivery_address}</p>
          {order.commune && <p className="text-brand-700">{order.commune}</p>}
        </div>
      </section>

      <table className="w-full text-left text-sm">
        <thead className="bg-gradient-to-r from-accent-500 to-accent-600 text-xs uppercase tracking-wide text-white print:[print-color-adjust:exact]">
          <tr>
            <th className="rounded-l-lg px-3 py-2">Désignation</th>
            <th className="px-3 py-2 text-right">Qté</th>
            <th className="px-3 py-2 text-right">Prix unitaire</th>
            <th className="rounded-r-lg px-3 py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {order.items.map((item) => (
            <tr key={item.id}>
              <td className="px-3 py-2">
                <p className="font-medium text-brand-900">{item.product_name}</p>
                <p className="text-xs text-brand-700">{item.variant_label}</p>
              </td>
              <td className="px-3 py-2 text-right">{item.quantity}</td>
              <td className="px-3 py-2 text-right">{formatFcfa(item.unit_price)}</td>
              <td className="px-3 py-2 text-right">{formatFcfa(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex justify-end">
        <dl className="w-full max-w-xs text-sm">
          <div className="flex justify-between py-1 text-brand-700">
            <dt>Sous-total</dt>
            <dd>{formatFcfa(order.subtotal)}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t-2 border-accent-500 pt-2 text-base font-extrabold text-brand-900">
            <dt>Total à payer</dt>
            <dd>{formatFcfa(order.total)}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-6 text-sm text-brand-700">Mode de paiement : {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}</p>
      {order.notes && <p className="mt-1 text-sm text-brand-700">Notes : {order.notes}</p>}

      <footer className="mt-10 border-t border-border pt-4 text-center text-xs text-brand-700">
        <p>Merci pour votre confiance.</p>
        <p className="mt-1 text-sm font-semibold text-brand-900">{INVOICE_PROVIDER_MENTION}</p>
      </footer>
    </article>
  )
}

/** Invoice page: toolbar (back, print / save as PDF) around the printable sheet. */
export function InvoiceDocument() {
  const params = useParams<{ id: string }>()
  const id = Number(params.id)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => fetchInvoice(id),
    enabled: Number.isInteger(id) && id > 0,
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/factures" className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-brand-700 transition-colors hover:border-accent-500 hover:text-accent-600">
          <Icon name="chevron-down" className="h-4 w-4 rotate-90" />
          Toutes les factures
        </Link>
        <Button type="button" onClick={() => window.print()} disabled={!data}>
          <Icon name="devis" className="h-4 w-4 text-accent-600" />
          Imprimer / Enregistrer en PDF
        </Button>
      </div>

      {isLoading && (
        <p role="status" className="text-sm text-brand-700">
          Chargement de la facture…
        </p>
      )}

      {isError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Facture introuvable.
        </p>
      )}

      {data && <InvoiceSheet invoice={data.data} seller={data.seller} />}
    </div>
  )
}
