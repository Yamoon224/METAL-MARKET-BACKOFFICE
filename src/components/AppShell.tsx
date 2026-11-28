'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { logout } from '@/features/auth/api'
import { useSession } from '@/features/auth/useSession'
import { isActive, visibleNavItems } from '@/lib/navigation'
import { Icon, type IconName } from './ui/Icon'

function navIconName(href: string): IconName {
  const name = href.replace('/', '')
  const known: IconName[] = ['dashboard', 'produits', 'categories', 'ventes-flash', 'bannieres', 'commandes', 'devis', 'parametres', 'equipe']

  return (known as string[]).includes(name) ? (name as IconName) : 'dashboard'
}

const SIDEBAR_WIDTH = '16rem'

/** Authenticated layout shell: sidebar navigation, topbar with the connected user and logout. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)

  const user = data?.user

  async function handleLogout() {
    await logout()
    router.push('/login')
  }

  return (
    <div className="min-h-screen">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />
      )}

      <aside
        style={{ width: SIDEBAR_WIDTH }}
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-brand-900 text-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-4">
          <Link href="/dashboard" className="flex flex-col leading-tight">
            <span className="text-base font-extrabold">METAL MARKET</span>
            <span className="text-xs opacity-70">Back-office</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Navigation du back-office">
          <ul className="flex flex-col gap-0.5">
            {visibleNavItems(user?.roles).map((item) => {
              const active = isActive(item.href, pathname)
              const iconName = navIconName(item.href)

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-md border-l-4 px-3 py-2 text-sm transition-colors ${
                      active ? 'border-accent-500 bg-white/10 font-semibold' : 'border-transparent opacity-85 hover:bg-white/10 hover:opacity-100'
                    }`}
                  >
                    <Icon name={iconName} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-[var(--sidebar-w)]" style={{ '--sidebar-w': SIDEBAR_WIDTH } as CSSProperties}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background px-4">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Afficher ou masquer le menu"
            className="rounded-md p-2 hover:bg-surface lg:hidden"
          >
            <Icon name="menu" />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <span className="flex min-w-0 items-center gap-2 truncate text-sm text-brand-900">
              <Icon name="user" className="h-5 w-5" />
              {user ? user.name : '…'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Déconnexion"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-brand-700 hover:bg-surface"
            >
              <Icon name="logout" className="h-4 w-4" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
