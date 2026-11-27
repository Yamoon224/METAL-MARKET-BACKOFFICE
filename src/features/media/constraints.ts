export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Format non supporté (JPG, PNG ou WebP uniquement).'
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image trop volumineuse (4 Mo maximum).'
  }

  return null
}
