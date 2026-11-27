import { cookies } from 'next/headers'
import { ADMIN_TOKEN_COOKIE } from '@/lib/adminSession'
import { API_BASE_URL } from '@/lib/apiClient'
import { validateImageFile } from '@/features/media/constraints'

function invalid(message: string) {
  return Response.json({ message, errors: { image: [message] } }, { status: 422 })
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value

  if (!token) {
    return Response.json({ message: 'Non authentifié.' }, { status: 401 })
  }

  const formData = await request.formData()
  const image = formData.get('image')

  if (!(image instanceof File)) {
    return invalid('Aucune image reçue.')
  }

  const problem = validateImageFile(image)
  if (problem) {
    return invalid(problem)
  }

  const body = new FormData()
  body.append('image', image, image.name)

  try {
    const response = await fetch(`${API_BASE_URL}/admin/media/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body,
    })

    const data = await response.json()

    return Response.json(data, { status: response.status })
  } catch {
    return Response.json({ message: 'Erreur serveur.' }, { status: 500 })
  }
}
