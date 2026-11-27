'use client'

import { useQuery } from '@tanstack/react-query'
import { Card } from '@/components/ui/Card'
import { fetchDashboardStats } from './api'
import type { DashboardStats as DashboardStatsData } from './types'

interface Tile {
  key: keyof DashboardStatsData
  label: string
}

const TILES: Tile[] = [
  { key: 'pendingOrders', label: 'Commandes en attente' },
  { key: 'newQuoteRequests', label: 'Devis non traités' },
  { key: 'totalProducts', label: 'Produits au catalogue' },
  { key: 'totalCategories', label: 'Catégories' },
]

export function DashboardStats() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
  })

  if (isError) {
    return (
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        Impossible de charger les statistiques du tableau de bord.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {TILES.map((tile) => (
        <Card key={tile.key}>
          <p className="text-sm text-brand-700">{tile.label}</p>
          <p className="mt-2 text-3xl font-bold text-brand-900">
            {isLoading || !data ? '…' : data[tile.key]}
          </p>
        </Card>
      ))}
    </div>
  )
}
