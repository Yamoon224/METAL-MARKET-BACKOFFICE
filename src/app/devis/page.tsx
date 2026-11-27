import { AppShell } from '@/components/AppShell'
import { QuotesAdmin } from '@/features/quotes/QuotesAdmin'

export default function DevisPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-xl font-semibold text-brand-900">Devis</h1>
      <QuotesAdmin />
    </AppShell>
  )
}
