import { adminApiFetch } from '@/lib/adminApiClient'
import type { SiteSettings } from './types'

interface SettingsResponse {
  data: SiteSettings
}

export async function fetchSettings(): Promise<SiteSettings> {
  const { data } = await adminApiFetch<SettingsResponse>('/settings')

  return data
}

export async function updateSettings(values: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data } = await adminApiFetch<SettingsResponse>('/settings', {
    method: 'PUT',
    body: { settings: values },
  })

  return data
}
