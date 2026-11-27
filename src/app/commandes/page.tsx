import { AppShell } from '@/components/AppShell'
import { OrdersAdmin } from '@/features/orders/OrdersAdmin'

export default function CommandesPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-xl font-semibold text-brand-900">Commandes</h1>
      <OrdersAdmin />
    </AppShell>
  )
}
