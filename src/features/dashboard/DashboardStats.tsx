'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Icon, type IconName } from '@/components/ui/Icon'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { formatFcfa } from '@/lib/currency'
import { fetchDashboard } from './api'
import { PeriodFilter } from './PeriodFilter'
import { SalesChart } from './SalesChart'
import type { DashboardData, DashboardRange } from './types'

interface Tile {
  label: string
  icon: IconName
  value: (data: DashboardData) => string | number
}

const TILES: Tile[] = [
  { label: 'Commandes en attente', icon: 'commandes', value: (data) => data.pending_orders },
  { label: 'Devis non traités', icon: 'devis', value: (data) => data.new_quotes },
  { label: 'Produits au catalogue', icon: 'produits', value: (data) => data.products_count },
  { label: 'Catégories', icon: 'categories', value: (data) => data.categories_count },
  { label: 'Commandes sur la période', icon: 'commandes', value: (data) => data.orders_total },
  { label: "Chiffre d'affaires sur la période", icon: 'wallet', value: (data) => formatFcfa(data.revenue_total) },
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
  const [range, setRange] = useState<DashboardRange>(30)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard', range],
    queryFn: () => fetchDashboard(range),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Tableau de bord</h1>
        <PeriodFilter value={range} onChange={setRange} />
      </div>

      {isError && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Impossible de charger les statistiques du tableau de bord.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile) => (
          <Card key={tile.label} className="flex items-start justify-between gap-3 transition-shadow hover:shadow-md">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{tile.label}</p>
              <p className="mt-2 truncate text-3xl font-bold text-brand-900">{isLoading || !data ? '…' : tile.value(data)}</p>
            </div>
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-600">
              <Icon name={tile.icon} className="h-5 w-5" />
            </span>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-brand-900">Chiffre d&apos;affaires par jour</h2>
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
