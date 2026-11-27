import { cookies } from 'next/headers'
import { apiFetch } from '@/lib/apiClient'
import { ADMIN_TOKEN_COOKIE } from '@/lib/adminSession'

export async function POST() {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value

  if (token) {
    try {
      await apiFetch('/auth/logout', { method: 'POST', token })
    } catch {
      // The local session is cleared below regardless of backend failure.
    }
  }

  cookieStore.delete(ADMIN_TOKEN_COOKIE)

  return new Response(null, { status: 204 })
}
