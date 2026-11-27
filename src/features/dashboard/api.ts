import { adminApiFetch } from '@/lib/adminApiClient'
import type { DashboardData, Period } from './types'

export async function fetchDashboard(days: Period): Promise<DashboardData> {
  const response = await adminApiFetch<{ data: DashboardData }>(`/dashboard?days=${days}`)

  return response.data
}
