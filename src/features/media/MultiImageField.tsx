'use client'

import { useId, useState, type ChangeEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ApiError } from '@/lib/apiClient'
import { uploadImage } from './api'
import { validateImageFile } from './constraints'

export const MAX_GALLERY_IMAGES = 10

export interface MultiImageFieldProps {
  /** Ordered image URLs; the first one is the cover. */
  value: string[]
  onChange: (urls: string[]) => void
  id?: string
  max?: number
}

/** Gallery editor: upload several files at once or paste URLs, pick the cover, remove images. */
export function MultiImageField({ value, onChange, id, max = MAX_GALLERY_IMAGES }: MultiImageFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [url, setUrl] = useState('')

  const remaining = max - value.length

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''

    if (files.length === 0) {
      return
    }

    const problems: string[] = []
    const accepted = files.slice(0, Math.max(0, remaining))

    if (files.length > accepted.length) {
      problems.push(`Maximum ${max} images : ${files.length - accepted.length} fichier(s) ignoré(s).`)
    }

    setErrors([])
    setUploading(true)

    const uploaded: string[] = []

    for (const file of accepted) {
      const problem = validateImageFile(file)

      if (problem) {
        problems.push(`${file.name} : ${problem}`)
        continue
      }

      try {
        uploaded.push((await uploadImage(file)).url)
      } catch (caught) {
        const message = caught instanceof ApiError ? (caught.body.errors?.image?.[0] ?? caught.body.message) : 'Échec de l’envoi. Réessayez.'
        problems.push(`${file.name} : ${message}`)
      }
    }

    if (uploaded.length > 0) {
      onChange([...value, ...uploaded])
    }

    setErrors(problems)
    setUploading(false)
  }

  function addUrl() {
    const trimmed = url.trim()

    if (trimmed === '' || remaining <= 0) {
      return
    }

    if (!value.includes(trimmed)) {
      onChange([...value, trimmed])
    }

    setUrl('')
  }

  function makeCover(index: number) {
    onChange([value[index], ...value.filter((_, i) => i !== index)])
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index))
  }

  return (
    <div className="flex flex-col gap-3">
      {value.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {value.map((src, index) => (
            <li key={src} className="overflow-hidden rounded-xl border border-border bg-background">
              <div className="relative aspect-square bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Image ${index + 1}`} className="h-full w-full object-cover" />
                {index === 0 && (
                  <Badge tone="accent" className="absolute left-2 top-2 bg-background">
                    Principale
                  </Badge>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                {index === 0 ? (
                  <span className="text-xs text-brand-700">Couverture</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(index)}
                    aria-label={`Définir l’image ${index + 1} comme principale`}
                    className="rounded-full px-2 py-1 text-xs font-medium text-accent-600 transition-colors hover:bg-accent-soft"
                  >
                    Principale
                  </button>
                )}
                <ActionIcon icon="trash" tone="danger" label={`Retirer l’image ${index + 1}`} onClick={() => remove(index)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-brand-700">
        {value.length} / {max} images · la première est l’image principale.
      </p>

      <input
        id={`${inputId}-file`}
        aria-label="Téléverser des images"
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading || remaining <= 0}
        onChange={handleFiles}
        className="text-sm"
      />

      <div className="flex gap-2">
        <input
          id={inputId}
          aria-label="URL de l’image"
          placeholder="…ou collez une URL d’image"
          value={url}
          disabled={remaining <= 0}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addUrl()
            }
          }}
          className="min-w-0 flex-1 rounded-full border border-accent-500 px-4 py-2"
        />
        <Button type="button" variant="secondary" onClick={addUrl} disabled={url.trim() === '' || remaining <= 0}>
          Ajouter
        </Button>
      </div>

      {uploading && <p className="text-sm text-brand-700">Envoi en cours…</p>}
      {errors.map((message) => (
        <p key={message} role="alert" className="text-sm text-red-700">
          {message}
        </p>
      ))}
    </div>
  )
}
