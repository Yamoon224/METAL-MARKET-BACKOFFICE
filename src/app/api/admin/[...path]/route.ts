import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { ApiError, apiFetch } from '@/lib/apiClient'
import { ADMIN_TOKEN_COOKIE } from '@/lib/adminSession'

type RouteParams = { path: string[] }

async function forward(request: NextRequest, { params }: { params: Promise<RouteParams> }) {
  const { path } = await params
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value

  if (!token) {
    return Response.json({ message: 'Non authentifié.' }, { status: 401 })
  }

  const search = request.nextUrl.search
  const targetPath = `/admin/${path.join('/')}${search}`

  let body: unknown
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'DELETE') {
    const text = await request.text()
    body = text.length > 0 ? JSON.parse(text) : undefined
  }

  try {
    const data = await apiFetch(targetPath, {
      method: request.method as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
      body,
      token,
    })

    if (data === undefined) {
      return new Response(null, { status: 204 })
    }

    return Response.json(data)
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json(error.body, { status: error.status })
    }

    return Response.json({ message: 'Erreur serveur.' }, { status: 500 })
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
}
