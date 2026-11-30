'use client'

import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ApiError } from '@/lib/apiClient'
import { fetchSettings, updateSettings } from './api'

interface FieldDef {
  key: string
  label: string
  placeholder: string
}

const FIELDS: FieldDef[] = [
  { key: 'phone', label: 'Téléphone', placeholder: '+225 07 07 20 97 79' },
  { key: 'whatsapp_number', label: 'Numéro WhatsApp', placeholder: '2250707209779' },
  { key: 'address', label: 'Adresse', placeholder: 'ex. Zone industrielle, Abidjan' },
  { key: 'opening_hours', label: "Horaires d'ouverture", placeholder: 'ex. Lun - Sam, 8h - 18h' },
]

export function SettingsForm() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: fetchSettings,
  })

  // Only the admin's in-progress edits live in state; the loaded settings
  // (from the query) fill in anything not yet touched. This avoids ever
  // needing an effect to "seed" state from the fetched data.
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const values: Record<string, string> = { ...data, ...edits }

  function handleChange(key: string, value: string) {
    setEdits((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      const updated = await updateSettings(values)
      setEdits((current) => ({ ...current, ...updated }))
      setSuccessMessage('Paramètres enregistrés.')
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 422 && error.body.errors) {
          setFieldErrors(error.body.errors)
        } else {
          setFormError(error.body.message)
        }
      } else {
        setFormError('Une erreur est survenue. Réessayez.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return <p className="text-sm text-brand-700">Chargement des paramètres…</p>
  }

  if (isError) {
    return <p className="text-sm text-red-700">Impossible de charger les paramètres.</p>
  }

  return (
    <Card className="max-w-xl">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}
        {successMessage && (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{successMessage}</p>
        )}

        {FIELDS.map((field) => (
          <div key={field.key} className="flex flex-col gap-1">
            <label htmlFor={field.key} className="text-sm font-medium">
              {field.label}
            </label>
            <input
              id={field.key}
              name={field.key}
              type="text"
              placeholder={field.placeholder}
              value={values[field.key] ?? ''}
              onChange={(event) => handleChange(field.key, event.target.value)}
              className="rounded-full border border-accent-500 px-4 py-2"
            />
            {fieldErrors[field.key]?.map((message) => (
              <p key={message} className="text-sm text-red-700">
                {message}
              </p>
            ))}
          </div>
        ))}

        <Button type="submit" disabled={isSubmitting} className="self-start">
          {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </form>
    </Card>
  )
}
