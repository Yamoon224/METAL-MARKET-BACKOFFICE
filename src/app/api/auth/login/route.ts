import { cookies } from 'next/headers'
import { ApiError, apiFetch, type ApiErrorBody } from '@/lib/apiClient'
import { ADMIN_TOKEN_COOKIE, ADMIN_TOKEN_COOKIE_MAX_AGE } from '@/lib/adminSession'

interface LoginResponse {
  user: {
    id: number
    name: string
    email: string
    roles: string[]
    is_active: boolean
  }
  token: string
}

export async function POST(request: Request) {
  const body = await request.json()

  try {
    const { user, token } = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body,
    })

    const cookieStore = await cookies()
    cookieStore.set(ADMIN_TOKEN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: ADMIN_TOKEN_COOKIE_MAX_AGE,
    })

    return Response.json({ user })
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json(error.body, { status: error.status })
    }

    const body: ApiErrorBody = { message: 'Erreur serveur.' }

    return Response.json(body, { status: 500 })
  }
}
