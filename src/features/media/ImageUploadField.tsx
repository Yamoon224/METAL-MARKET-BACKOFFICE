'use client'

import { useId, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ApiError } from '@/lib/apiClient'
import { uploadImage } from './api'
import { validateImageFile } from './constraints'

export interface ImageUploadFieldProps {
  value: string
  onChange: (url: string) => void
  id?: string
}

export function ImageUploadField({ value, onChange, id }: ImageUploadFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    const problem = validateImageFile(file)
    if (problem) {
      setError(problem)
      return
    }

    setError(null)
    setUploading(true)

    try {
      const uploaded = await uploadImage(file)
      onChange(uploaded.url)
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.body.errors?.image?.[0] ?? caught.body.message)
      } else {
        setError('Échec de l’envoi. Réessayez.')
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {value && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Aperçu" className="h-16 w-16 rounded-md border border-border object-cover" />
          <Button type="button" variant="secondary" size="sm" onClick={() => onChange('')}>
            Retirer
          </Button>
        </div>
      )}

      <input
        id={`${inputId}-file`}
        aria-label="Téléverser une image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading}
        onChange={handleFile}
        className="text-sm"
      />

      <input
        id={inputId}
        aria-label="URL de l’image"
        placeholder="…ou collez une URL d’image"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-full border border-accent-500 px-4 py-2"
      />

      {uploading && <p className="text-sm text-brand-700">Envoi en cours…</p>}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
