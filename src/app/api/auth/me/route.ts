import { cookies } from 'next/headers'
import { ApiError, apiFetch } from '@/lib/apiClient'
import { ADMIN_TOKEN_COOKIE } from '@/lib/adminSession'

interface MeResponse {
  data: {
    id: number
    name: string
    email: string
    roles: string[]
    is_active: boolean
  }
}

export async function GET() {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value

  if (!token) {
    return Response.json({ message: 'Non authentifié.' }, { status: 401 })
  }

  try {
    const { data } = await apiFetch<MeResponse>('/auth/me', { token })

    return Response.json({ user: data })
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json(error.body, { status: error.status })
    }

    return Response.json({ message: 'Erreur serveur.' }, { status: 500 })
  }
}
