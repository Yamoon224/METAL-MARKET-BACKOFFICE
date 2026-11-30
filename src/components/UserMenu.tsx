'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './ui/Icon'

export interface UserMenuProps {
  user?: { name: string; email: string; roles: string[] }
  onLogout: () => void
  /** `topbar` opens downwards, `sidebar` opens upwards (or sideways when the sidebar is collapsed). */
  placement: 'topbar' | 'sidebar'
  /** Icon-only trigger (collapsed sidebar). */
  compact?: boolean
}

const ROLE_LABELS: Record<string, string> = { admin: 'Administrateur', manager: 'Gérant' }

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?'
  )
}

const ITEM = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-brand-900 hover:bg-surface'

/** User avatar button with a dropdown: Profil, Paramètres, Déconnexion. */
export function UserMenu({ user, onLogout, placement, compact = false }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const name = user?.name ?? '…'
  const role = user?.roles.map((r) => ROLE_LABELS[r] ?? r).join(', ')
  const isSidebar = placement === 'sidebar'

  const panelPosition = isSidebar
    ? compact
      ? 'bottom-0 left-full ml-2'
      : 'bottom-full left-0 mb-2'
    : 'right-0 top-full mt-2'

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Menu utilisateur ${name}`}
        className={`flex items-center gap-2.5 rounded-full text-sm transition-colors ${
          isSidebar ? 'w-full p-2 text-sb-fg hover:bg-sb-hover' : 'p-1.5 text-tb-fg hover:bg-tb-hover sm:pr-3'
        } ${compact ? 'justify-center' : ''}`}
      >
        <span
          aria-hidden
          className="grid h-9 w-9 flex-none place-items-center rounded-full bg-accent-500 text-sm font-bold text-white"
        >
          {user ? initials(user.name) : <Icon name="user" className="h-4 w-4" />}
        </span>
        {!compact && (
          <span className={`min-w-0 flex-1 text-left leading-tight ${isSidebar ? '' : 'hidden sm:block'}`}>
            <span className="block truncate font-medium">{name}</span>
            {role && <span className={`block truncate text-xs ${isSidebar ? 'text-sb-muted' : 'text-tb-muted'}`}>{role}</span>}
          </span>
        )}
        {!compact && (
          <Icon
            name="chevron-down"
            className={`hidden h-4 w-4 transition-transform sm:block ${open === isSidebar ? 'rotate-0' : 'rotate-180'}`}
          />
        )}
      </button>

      {open && (
        <div
          aria-label="Menu utilisateur"
          className={`absolute z-50 w-64 rounded-xl border border-border bg-background p-1.5 text-brand-900 shadow-xl ${panelPosition}`}
        >
          <div className="border-b border-border px-3 pb-2 pt-1.5">
            <p className="truncate text-sm font-semibold">{name}</p>
            {user?.email && <p className="truncate text-xs text-brand-700">{user.email}</p>}
          </div>

          <div className="py-1.5">
            <Link href="/profil" onClick={() => setOpen(false)} className={ITEM}>
              <Icon name="user" className="h-4 w-4" />
              Profil
            </Link>
            <Link href="/parametres" onClick={() => setOpen(false)} className={ITEM}>
              <Icon name="parametres" className="h-4 w-4" />
              Paramètres
            </Link>
          </div>

          <div className="border-t border-border pt-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onLogout()
              }}
              className={`${ITEM} text-red-700 hover:bg-red-50`}
            >
              <Icon name="logout" className="h-4 w-4" />
              Déconnexion
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
