import { AppShell } from '@/components/AppShell'
import { ProductsAdmin } from '@/features/catalog/ProductsAdmin'

export default function ProduitsPage() {
  return (
    <AppShell>
      <ProductsAdmin />
    </AppShell>
  )
}
