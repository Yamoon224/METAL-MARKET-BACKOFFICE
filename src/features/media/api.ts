import { ApiError, type ApiErrorBody } from '@/lib/apiClient'

export interface UploadedImage {
  path: string
  url: string
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const body = new FormData()
  body.append('image', file)

  const response = await fetch('/api/media/upload', { method: 'POST', body })
  const data = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, data as ApiErrorBody)
  }

  return data as UploadedImage
}
