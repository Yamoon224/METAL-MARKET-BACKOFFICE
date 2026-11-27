export type StaffRole = 'admin' | 'manager'

export interface StaffMember {
  id: number
  name: string
  email: string
  roles: string[]
  is_active: boolean
}

export interface StaffPayload {
  name?: string
  email?: string
  password?: string
  role?: StaffRole
  is_active?: boolean
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Administrateur',
  manager: 'Gérant',
}
