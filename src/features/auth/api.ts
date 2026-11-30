import { ApiError, type ApiErrorBody } from '@/lib/apiClient'

export interface AdminUser {
  id: string
  name: string
  email: string
  roles: string[]
  is_active: boolean
}

export interface LoginPayload {
  email: string
  password: string
}

async function parseOrThrow<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T
  }

  const data = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, data as ApiErrorBody)
  }

  return data as T
}

export async function login(payload: LoginPayload): Promise<{ user: AdminUser }> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  return parseOrThrow(response)
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' })
}

export async function getSession(): Promise<{ user: AdminUser } | null> {
  const response = await fetch('/api/auth/me')

  if (response.status === 401) {
    return null
  }

  return parseOrThrow(response)
}

export interface UpdateProfilePayload {
  name: string
  email: string
}

export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<{ user: AdminUser }> {
  const response = await fetch('/api/auth/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  return parseOrThrow(response)
}

export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  const response = await fetch('/api/auth/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  return parseOrThrow(response)
}
