import { ApiError, type ApiErrorBody } from '@/lib/apiClient'

export interface AdminApiFetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
}

/**
 * Calls the local `/api/admin/*` proxy (same-origin, so the httpOnly admin
 * session cookie is sent automatically) which attaches the Sanctum bearer
 * token server-side before forwarding to the Laravel API.
 */
export async function adminApiFetch<T>(path: string, options: AdminApiFetchOptions = {}): Promise<T> {
  const response = await fetch(`/api/admin${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const data = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, data as ApiErrorBody)
  }

  return data as T
}
