import { AppShell } from '@/components/AppShell'
import { DashboardStats } from '@/features/dashboard/DashboardStats'

export default function DashboardPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-xl font-semibold text-brand-900">Tableau de bord</h1>
      <DashboardStats />
    </AppShell>
  )
}
