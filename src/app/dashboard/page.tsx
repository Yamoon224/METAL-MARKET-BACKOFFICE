'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { logout } from '@/features/auth/api'

export default function DashboardPage() {
  const router = useRouter()

  async function handleLogout() {
    await logout()
    router.push('/login')
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-brand-900">Tableau de bord</h1>
        <Button variant="secondary" size="sm" onClick={handleLogout}>
          Se déconnecter
        </Button>
      </div>
      <p className="text-sm text-brand-700">
        Bienvenue dans l’espace d’administration METAL MARKET.
      </p>
    </main>
  )
}
