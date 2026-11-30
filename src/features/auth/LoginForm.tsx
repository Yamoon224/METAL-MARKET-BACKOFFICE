'use client'

import { useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { ApiError } from '@/lib/apiClient'
import { login } from './api'

const DEFAULT_REDIRECT = '/dashboard'

function safeNextPath(next: string | null): string {
  if (!next) {
    return DEFAULT_REDIRECT
  }

  try {
    const url = new URL(next, window.location.origin)
    const path = `${url.pathname}${url.search}${url.hash}`

    const isSafe =
      url.origin === window.location.origin &&
      url.pathname !== '/login' &&
      url.pathname !== '/' &&
      path.startsWith('/') &&
      !path.startsWith('//') &&
      !path.startsWith('/\\')

    return isSafe ? path : DEFAULT_REDIRECT
  } catch {
    return DEFAULT_REDIRECT
  }
}

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    try {
      await login({ email, password })

      router.push(safeNextPath(searchParams.get('next')))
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

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {formError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-brand-900">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="ex. admin@metal-market.ci"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded-full border border-accent-500 px-4 py-2"
        />
        {fieldErrors.email?.map((message) => (
          <p key={message} className="text-sm text-red-700">
            {message}
          </p>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium text-brand-900">
          Mot de passe
        </label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {fieldErrors.password?.map((message) => (
          <p key={message} className="text-sm text-red-700">
            {message}
          </p>
        ))}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-2.5 text-base font-bold"
      >
        <Icon name="login" className="h-4 w-4 text-accent-600" />
        {isSubmitting ? 'Connexion…' : 'Se connecter'}
      </Button>
    </form>
  )
}
