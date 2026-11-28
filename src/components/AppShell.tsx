'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { logout } from '@/features/auth/api'
import { useSession } from '@/features/auth/useSession'
import { isActive, visibleNavItems } from '@/lib/navigation'
import { Icon, type IconName } from './ui/Icon'
import { UserMenu } from './UserMenu'

function navIconName(href: string): IconName {
  const name = href.replace('/', '')
  const known: IconName[] = ['dashboard', 'produits', 'categories', 'ventes-flash', 'bannieres', 'commandes', 'devis', 'parametres', 'equipe']

  return (known as string[]).includes(name) ? (name as IconName) : 'dashboard'
}

const SIDEBAR_WIDTH = '16rem'
const SIDEBAR_WIDTH_COLLAPSED = '4.5rem'
const COLLAPSE_KEY = 'mm-backoffice-sidebar-collapsed'
const COLLAPSE_EVENT = 'mm-sidebar-collapse'

/** Optional link to the public shop, shown in the top bar when configured. */
const STORE_URL = process.env.NEXT_PUBLIC_STORE_URL

const SHORTCUTS: { href: string; label: string; icon: IconName }[] = [
  { href: '/produits', label: 'Ajouter un produit', icon: 'plus' },
  { href: '/commandes', label: 'Voir les commandes', icon: 'commandes' },
  { href: '/devis', label: 'Voir les devis', icon: 'devis' },
  { href: '/ventes-flash', label: 'Voir les ventes flash', icon: 'ventes-flash' },
]

function subscribeToCollapse(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(COLLAPSE_EVENT, callback)

  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(COLLAPSE_EVENT, callback)
  }
}

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

function useSidebarCollapsed(): [boolean, (next: boolean) => void] {
  const collapsed = useSyncExternalStore(subscribeToCollapse, readCollapsed, () => false)

  function setCollapsed(next: boolean) {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0')
    } catch {
      // Storage unavailable (private mode): the choice just isn't remembered.
    }
    window.dispatchEvent(new Event(COLLAPSE_EVENT))
  }

  return [collapsed, setCollapsed]
}

const BAR_BUTTON = 'grid h-9 w-9 place-items-center rounded-lg text-brand-700 transition-colors hover:bg-surface hover:text-brand-900'

/** Authenticated layout shell: collapsible sidebar, top bar with shortcuts and the user menu. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useSidebarCollapsed()

  const user = data?.user

  async function handleLogout() {
    await logout()
    router.push('/')
  }

  const closeMobile = () => setMobileOpen(false)
  // The collapsed (icon-only) layout only exists on desktop; on mobile the drawer always shows labels.
  const labelClass = collapsed ? 'lg:hidden' : ''

  return (
    <div className="min-h-screen">
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden" onClick={closeMobile} aria-hidden />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-brand-900 to-brand-800 text-white shadow-xl transition-[transform,width] duration-200 lg:translate-x-0 lg:shadow-none ${
          collapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <Link href="/dashboard" onClick={closeMobile} className="flex min-w-0 flex-col leading-tight">
            <span className="text-base font-extrabold tracking-tight">
              {collapsed ? (
                <>
                  <span className="lg:hidden">METAL MARKET</span>
                  <span className="hidden lg:inline">
                    M<span className="text-accent-500">M</span>
                  </span>
                </>
              ) : (
                'METAL MARKET'
              )}
            </span>
            <span className={`text-xs opacity-70 ${labelClass}`}>Back-office</span>
          </Link>
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Fermer le menu"
            className="grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10 lg:hidden"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Navigation du back-office">
          <ul className="flex flex-col gap-1">
            {visibleNavItems(user?.roles).map((item) => {
              const active = isActive(item.href, pathname)

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeMobile}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${active ? 'bg-accent-500 font-semibold text-white shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                  >
                    <Icon name={navIconName(item.href)} />
                    <span className={labelClass}>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
            title={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
            className={`mb-2 hidden w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:flex ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Icon name={collapsed ? 'chevrons-right' : 'chevrons-left'} />
            {!collapsed && <span>Réduire le menu</span>}
          </button>
          <UserMenu user={user} onLogout={handleLogout} placement="sidebar" compact={collapsed} />
        </div>
      </aside>

      <div
        className="flex min-h-screen flex-col transition-[padding] duration-200 lg:pl-[var(--sidebar-w)]"
        style={{ '--sidebar-w': collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH } as CSSProperties}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center gap-1.5 border-b border-border bg-background/85 px-3 backdrop-blur sm:px-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Afficher le menu"
            className={`${BAR_BUTTON} lg:hidden`}
          >
            <Icon name="menu" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Agrandir le menu latéral' : 'Réduire le menu latéral'}
            className={`${BAR_BUTTON} hidden lg:grid`}
          >
            <Icon name="menu" />
          </button>

          <nav aria-label="Raccourcis" className="ml-1 hidden items-center gap-0.5 sm:flex">
            {SHORTCUTS.map((shortcut) => (
              <Link key={shortcut.href} href={shortcut.href} title={shortcut.label} aria-label={shortcut.label} className={BAR_BUTTON}>
                <Icon name={shortcut.icon} className="h-[18px] w-[18px]" />
              </Link>
            ))}
            {STORE_URL && (
              <a
                href={STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Voir la boutique"
                aria-label="Voir la boutique"
                className={BAR_BUTTON}
              >
                <Icon name="store" className="h-[18px] w-[18px]" />
              </a>
            )}
          </nav>

          <div className="ml-auto">
            <UserMenu user={user} onLogout={handleLogout} placement="topbar" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  )
}
