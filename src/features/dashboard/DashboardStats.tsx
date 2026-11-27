'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { formatFcfa } from '@/lib/currency'
import { fetchDashboard } from './api'
import { PeriodFilter } from './PeriodFilter'
import { SalesChart } from './SalesChart'
import type { DashboardData, Period } from './types'

interface Tile {
  label: string
  value: (data: DashboardData) => string | number
}

const TILES: Tile[] = [
  { label: 'Commandes en attente', value: (data) => data.pending_orders },
  { label: 'Devis non traités', value: (data) => data.new_quotes },
  { label: 'Produits au catalogue', value: (data) => data.products_count },
  { label: 'Catégories', value: (data) => data.categories_count },
  { label: 'Commandes sur la période', value: (data) => data.orders_total },
  { label: "Chiffre d'affaires sur la période", value: (data) => formatFcfa(data.revenue_total) },
]

function lowStockRows(data: DashboardData): Row[] {
  return data.low_stock.map((item) => ({
    key: item.variant_id,
    cells: [
      item.product_name,
      item.variant_label,
      {
        value: item.stock_quantity,
        node: <Badge tone={item.stock_quantity === 0 ? 'danger' : 'accent'}>{item.stock_quantity}</Badge>,
      },
    ],
  }))
}

export function DashboardStats() {
  const [days, setDays] = useState<Period>(30)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard', days],
    queryFn: () => fetchDashboard(days),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-brand-900">Tableau de bord</h1>
        <PeriodFilter value={days} onChange={setDays} />
      </div>

      {isError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          Impossible de charger les statistiques du tableau de bord.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile) => (
          <Card key={tile.label}>
            <p className="text-sm text-brand-700">{tile.label}</p>
            <p className="mt-2 text-3xl font-bold text-brand-900">{isLoading || !data ? '…' : tile.value(data)}</p>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-brand-900">Chiffre d&apos;affaires par jour</h2>
        {data ? (
          <SalesChart days={data.sales_by_day} revenueTotal={data.revenue_total} />
        ) : (
          <p className="text-sm text-brand-700">…</p>
        )}
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-brand-900">Stock bas</h2>
          <Link href="/produits" className="text-sm font-medium text-accent-600 hover:underline">
            Gérer les produits
          </Link>
        </div>
        <DataTable
          loading={isLoading}
          emptyMessage="Aucun produit en stock bas."
          paginate={false}
          columns={[{ header: 'Produit' }, { header: 'Variante' }, { header: 'Stock', type: 'number', align: 'right' }]}
          rows={data ? lowStockRows(data) : []}
        />
      </Card>
    </div>
  )
}
