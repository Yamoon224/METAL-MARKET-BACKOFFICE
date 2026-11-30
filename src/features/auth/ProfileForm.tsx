'use client'

import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { ApiError } from '@/lib/apiClient'
import { changePassword, updateProfile } from './api'
import { useSession } from './useSession'

const INPUT = 'w-full rounded-full border border-accent-500 px-4 py-2'

function FieldErrors({ messages }: { messages?: string[] }) {
  return messages?.map((message) => (
    <p key={message} className="text-sm text-red-700">
      {message}
    </p>
  )) ?? null
}

function useFormState() {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function run(action: () => Promise<void>, successMessage: string) {
    setFieldErrors({})
    setFormError(null)
    setSuccess(null)
    setIsSubmitting(true)

    try {
      await action()
      setSuccess(successMessage)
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

  return { fieldErrors, formError, success, isSubmitting, run }
}

function Feedback({ formError, success }: { formError: string | null; success: string | null }) {
  return (
    <>
      {formError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}
      {success && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{success}</p>}
    </>
  )
}

function InfoCard() {
  const queryClient = useQueryClient()
  const { data } = useSession()
  const user = data?.user
  const [edits, setEdits] = useState<{ name?: string; email?: string }>({})
  const state = useFormState()

  const name = edits.name ?? user?.name ?? ''
  const email = edits.email ?? user?.email ?? ''

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void state.run(async () => {
      await updateProfile({ name, email })
      setEdits({})
      await queryClient.invalidateQueries({ queryKey: ['admin-session'] })
    }, 'Profil mis à jour.')
  }

  return (
    <Card>
      <h2 className="mb-4 text-base font-semibold text-brand-900">Informations personnelles</h2>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Feedback formError={state.formError} success={state.success} />

        <div className="flex flex-col gap-1">
          <label htmlFor="profile-name" className="text-sm font-medium">
            Nom
          </label>
          <input
            id="profile-name"
            value={name}
            placeholder="ex. Awa Koné"
            autoComplete="name"
            onChange={(event) => setEdits((current) => ({ ...current, name: event.target.value }))}
            className={INPUT}
          />
          <FieldErrors messages={state.fieldErrors.name} />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="profile-email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="profile-email"
            type="email"
            value={email}
            placeholder="ex. awa@metal-market.ci"
            autoComplete="email"
            onChange={(event) => setEdits((current) => ({ ...current, email: event.target.value }))}
            className={INPUT}
          />
          <FieldErrors messages={state.fieldErrors.email} />
        </div>

        <Button type="submit" disabled={state.isSubmitting || !user} className="self-start">
          {state.isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </form>
    </Card>
  )
}

function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const state = useFormState()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void state.run(async () => {
      await changePassword({
        current_password: currentPassword,
        password,
        password_confirmation: confirmation,
      })
      setCurrentPassword('')
      setPassword('')
      setConfirmation('')
    }, 'Mot de passe modifié.')
  }

  return (
    <Card>
      <h2 className="mb-4 text-base font-semibold text-brand-900">Changer le mot de passe</h2>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Feedback formError={state.formError} success={state.success} />

        <div className="flex flex-col gap-1">
          <label htmlFor="current-password" className="text-sm font-medium">
            Mot de passe actuel
          </label>
          <PasswordInput
            id="current-password"
            autoComplete="current-password"
            placeholder="Votre mot de passe actuel"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <FieldErrors messages={state.fieldErrors.current_password} />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="new-password" className="text-sm font-medium">
            Nouveau mot de passe
          </label>
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            placeholder="Au moins 8 caractères"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <FieldErrors messages={state.fieldErrors.password} />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="confirm-password" className="text-sm font-medium">
            Confirmer le nouveau mot de passe
          </label>
          <PasswordInput
            id="confirm-password"
            autoComplete="new-password"
            placeholder="Répétez le nouveau mot de passe"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>

        <Button type="submit" disabled={state.isSubmitting} className="self-start">
          {state.isSubmitting ? 'Modification…' : 'Modifier le mot de passe'}
        </Button>
      </form>
    </Card>
  )
}

export function ProfileForm() {
  return (
    <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
      <InfoCard />
      <PasswordCard />
    </div>
  )
}
