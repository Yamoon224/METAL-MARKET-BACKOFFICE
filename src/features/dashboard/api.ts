import { adminApiFetch } from '@/lib/adminApiClient'
import type { DashboardData, DashboardRange } from './types'

/** A preset number of days, or a custom inclusive `{ from, to }` range (YYYY-MM-DD). */
export async function fetchDashboard(range: DashboardRange): Promise<DashboardData> {
  const query = typeof range === 'number' ? `days=${range}` : `from=${range.from}&to=${range.to}`
  const response = await adminApiFetch<{ data: DashboardData }>(`/dashboard?${query}`)

  return response.data
}
