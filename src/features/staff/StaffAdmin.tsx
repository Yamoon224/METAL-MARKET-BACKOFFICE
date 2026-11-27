'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ActionIcon } from '@/components/ui/ActionIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DataTable, type Row } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { useSession } from '@/features/auth/useSession'
import { ApiError } from '@/lib/apiClient'
import { createStaffMember, deleteStaffMember, fetchStaff, updateStaffMember } from './api'
import { ROLE_LABELS, type StaffMember, type StaffPayload, type StaffRole } from './types'

const FIELDS = ['name', 'email', 'password', 'role', 'is_active']

const EMPTY_FORM = { name: '', email: '', password: '', role: 'manager' as StaffRole, is_active: true }

type FormState = typeof EMPTY_FORM

function roleOf(member: StaffMember): StaffRole {
  return member.roles.includes('admin') ? 'admin' : 'manager'
}

function toFormState(member: StaffMember): FormState {
  return { name: member.name, email: member.email, password: '', role: roleOf(member), is_active: member.is_active }
}

/** Messages of a 422 that no input displays inline (business rules such as "last admin"): shown in the banner. */
function bannerMessage(error: ApiError): string | null {
  const unmatched = Object.entries(error.body.errors ?? {})
    .filter(([key]) => !FIELDS.includes(key))
    .flatMap(([, messages]) => messages)

  if (unmatched.length > 0) {
    return unmatched.join(' ')
  }

  return error.status === 422 && error.body.errors ? null : error.body.message
}

function FieldErrors({ messages }: { messages?: string[] }) {
  return messages?.map((message) => (
    <p key={message} className="text-sm text-red-700">
      {message}
    </p>
  )) ?? null
}

function StaffTable() {
  const [members, setMembers] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [listError, setListError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    void fetchStaff().then((result) => {
      if (cancelled) {
        return
      }
      setMembers(result)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  function openEdit(member: StaffMember) {
    setEditing(member)
    setForm(toFormState(member))
    setFieldErrors({})
    setFormError(null)
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    const payload: StaffPayload = { name: form.name, email: form.email, role: form.role, is_active: form.is_active }
    if (!editing || form.password !== '') {
      payload.password = form.password
    }

    try {
      if (editing) {
        await updateStaffMember(editing.id, payload)
      } else {
        await createStaffMember(payload)
      }

      setModalOpen(false)
      reload()
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 422 && error.body.errors) {
          setFieldErrors(error.body.errors)
        }
        setFormError(bannerMessage(error))
      } else {
        setFormError('Une erreur est survenue. Réessayez.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(member: StaffMember) {
    if (!window.confirm(`Supprimer le compte de « ${member.name} » ?`)) {
      return
    }

    setListError(null)

    try {
      await deleteStaffMember(member.id)
      reload()
    } catch (error) {
      if (error instanceof ApiError) {
        const detail = Object.values(error.body.errors ?? {}).flat().join(' ')
        setListError(detail || error.body.message)
      } else {
        setListError('Une erreur est survenue. Réessayez.')
      }
    }
  }

  const rows: Row[] = members.map((member) => {
    const role = roleOf(member)

    return {
      key: member.id,
      cells: [
        member.name,
        member.email,
        { value: role, node: <Badge tone={role === 'admin' ? 'accent' : 'neutral'}>{ROLE_LABELS[role]}</Badge>, text: ROLE_LABELS[role] },
        {
          value: member.is_active ? 1 : 0,
          node: <Badge tone={member.is_active ? 'success' : 'neutral'}>{member.is_active ? 'Actif' : 'Désactivé'}</Badge>,
          text: member.is_active ? 'actif' : 'désactivé',
        },
        {
          value: member.id,
          node: (
            <div className="flex justify-end gap-1">
              <ActionIcon icon="pencil" label="Modifier" onClick={() => openEdit(member)} />
              <ActionIcon icon="trash" label="Supprimer" tone="danger" onClick={() => handleDelete(member)} />
            </div>
          ),
        },
      ],
    }
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-brand-900">Équipe</h1>
        <Button onClick={openCreate}>Nouveau membre</Button>
      </div>

      {listError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {listError}
        </p>
      )}

      <DataTable
        loading={loading}
        emptyMessage="Aucun membre."
        columns={[
          { header: 'Nom' },
          { header: 'Email' },
          { header: 'Rôle' },
          { header: 'Statut' },
          { header: 'Actions', actions: true, align: 'right' },
        ]}
        rows={rows}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Modifier le membre' : 'Nouveau membre'} size="md">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="staff-name" className="text-sm font-medium">
              Nom
            </label>
            <input
              id="staff-name"
              placeholder="ex. Awa Koné"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="rounded-md border border-border px-3 py-2"
            />
            <FieldErrors messages={fieldErrors.name} />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="staff-email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="staff-email"
              placeholder="ex. awa@metal-market.ci"
              type="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className="rounded-md border border-border px-3 py-2"
            />
            <FieldErrors messages={fieldErrors.email} />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="staff-password" className="text-sm font-medium">
              Mot de passe
            </label>
            <input
              id="staff-password"
              type="password"
              autoComplete="new-password"
              placeholder={editing ? 'laisser vide pour ne pas changer' : 'Au moins 8 caractères'}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              className="rounded-md border border-border px-3 py-2"
            />
            <FieldErrors messages={fieldErrors.password} />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="staff-role" className="text-sm font-medium">
              Rôle
            </label>
            <select
              id="staff-role"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as StaffRole })}
              className="rounded-md border border-border px-3 py-2"
            >
              {(Object.keys(ROLE_LABELS) as StaffRole[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
            <FieldErrors messages={fieldErrors.role} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} />
            Compte actif
          </label>
          <FieldErrors messages={fieldErrors.is_active} />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

/** Staff management is reserved to admins: others get a message and the API is never called. */
export function StaffAdmin() {
  const { data, isLoading } = useSession()

  if (isLoading) {
    return <p className="text-sm text-brand-700">…</p>
  }

  if (!data?.user.roles.includes('admin')) {
    return (
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        Accès réservé aux administrateurs.
      </p>
    )
  }

  return <StaffTable />
}
