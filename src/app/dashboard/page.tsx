import { AppShell } from '@/components/AppShell'
import { DashboardStats } from '@/features/dashboard/DashboardStats'

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardStats />
    </AppShell>
  )
}
