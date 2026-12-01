import { cookies } from 'next/headers'
import { ADMIN_TOKEN_COOKIE } from '@/lib/adminSession'
import { API_BASE_URL } from '@/lib/apiClient'

const ALLOWED_EXTENSIONS = ['csv', 'xlsx', 'sql']
const MAX_BYTES = 10 * 1024 * 1024

function invalid(message: string) {
  return Response.json({ message, errors: { file: [message] } }, { status: 422 })
}

/** Multipart upload: the generic JSON proxy cannot forward files, so this route does it. */
export async function POST(request: Request) {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value

  if (!token) {
    return Response.json({ message: 'Non authentifié.' }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file')

  if (!(file instanceof File)) {
    return invalid('Aucun fichier reçu.')
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return invalid('Format non pris en charge (CSV, XLSX ou SQL).')
  }

  if (file.size > MAX_BYTES) {
    return invalid('Fichier trop volumineux (10 Mo maximum).')
  }

  const body = new FormData()
  body.append('file', file, file.name)
  body.append('dry_run', formData.get('dry_run') === '1' ? '1' : '0')

  try {
    const response = await fetch(`${API_BASE_URL}/admin/products/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body,
    })

    return Response.json(await response.json(), { status: response.status })
  } catch {
    return Response.json({ message: 'Erreur serveur.' }, { status: 500 })
  }
}
