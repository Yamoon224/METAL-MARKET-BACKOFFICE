import { adminApiFetch } from '@/lib/adminApiClient'
import type { StaffMember, StaffPayload } from './types'

export async function fetchStaff(): Promise<StaffMember[]> {
  const response = await adminApiFetch<{ data: StaffMember[] }>('/staff')

  return response.data
}

export async function createStaffMember(payload: StaffPayload): Promise<StaffMember> {
  const response = await adminApiFetch<{ data: StaffMember }>('/staff', { method: 'POST', body: payload })

  return response.data
}

export async function updateStaffMember(id: number, payload: StaffPayload): Promise<StaffMember> {
  const response = await adminApiFetch<{ data: StaffMember }>(`/staff/${id}`, { method: 'PUT', body: payload })

  return response.data
}

export async function deleteStaffMember(id: number): Promise<void> {
  await adminApiFetch<void>(`/staff/${id}`, { method: 'DELETE' })
}
