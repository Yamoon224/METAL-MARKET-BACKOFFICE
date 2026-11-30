import { Suspense } from 'react'
import { AppShell } from '@/components/AppShell'
import { InvoiceDocument } from '@/features/invoices/InvoiceDocument'

// Dynamic segment: the shell reads the pathname, so the whole page waits inside Suspense.
export default function FactureDetailPage() {
  return (
    <Suspense fallback={null}>
      <AppShell>
        <InvoiceDocument />
      </AppShell>
    </Suspense>
  )
}
