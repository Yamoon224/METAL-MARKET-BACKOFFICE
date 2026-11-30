'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { logout } from '@/features/auth/api'
import { useSession } from '@/features/auth/useSession'
import { isActive, visibleNavGroups } from '@/lib/navigation'
import { AppearanceDrawer } from './AppearanceDrawer'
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

/** `label` is the full accessible name; `text` is the short caption shown beside the icon. */
const SHORTCUTS: { href: string; label: string; text: string; icon: IconName }[] = [
  { href: '/produits', label: 'Ajouter un produit', text: 'Produit', icon: 'plus' },
  { href: '/commandes', label: 'Voir les commandes', text: 'Commandes', icon: 'commandes' },
  { href: '/devis', label: 'Voir les devis', text: 'Devis', icon: 'devis' },
  { href: '/ventes-flash', label: 'Voir les ventes flash', text: 'Ventes flash', icon: 'ventes-flash' },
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

const SHORTCUT_LINK =
  'flex h-9 items-center justify-center gap-2 rounded-full px-2.5 text-sm font-medium text-tb-muted transition-colors hover:bg-tb-hover hover:text-tb-fg md:px-3.5'

const BAR_BUTTON = 'grid h-9 w-9 place-items-center rounded-full text-tb-muted transition-colors hover:bg-tb-hover hover:text-tb-fg'

/** Authenticated layout shell: sectioned sidebar, top bar with shortcuts, appearance panel and the user menu. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [collapsed, setCollapsed] = useSidebarCollapsed()

  const user = data?.user

  async function handleLogout() {
    await logout()
    router.push('/')
  }

  const closeMobile = () => setMobileOpen(false)
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  // The collapsed (icon-only) layout only exists on desktop; on mobile the drawer always shows labels.
  const labelClass = collapsed ? 'lg:hidden' : ''

  return (
    <div className="min-h-screen">
      {mobileOpen && <div className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden" onClick={closeMobile} aria-hidden />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-sb-border bg-sb-bg text-sb-fg shadow-xl transition-[transform,width] duration-200 lg:translate-x-0 lg:shadow-none ${
          collapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sb-border px-4">
          <Link href="/dashboard" onClick={closeMobile} className="flex min-w-0 items-center gap-3 leading-tight">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-500 text-sm font-extrabold text-white shadow-sm">
              MM
            </span>
            <span className={`flex min-w-0 flex-col ${labelClass}`}>
              <span className="truncate text-base font-extrabold tracking-tight">METAL MARKET</span>
              <span className="text-xs text-sb-muted">Back-office</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Fermer le menu"
            className="grid h-8 w-8 place-items-center rounded-full hover:bg-sb-hover lg:hidden"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigation du back-office">
          {visibleNavGroups(user?.roles).map((group, index) => (
            <section key={group.id} aria-label={group.label} className={index > 0 ? 'mt-5' : ''}>
              <p className={`mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-sb-muted ${labelClass}`}>{group.label}</p>
              {collapsed && index > 0 && <div aria-hidden className="mx-3 mb-2 hidden border-t border-sb-border lg:block" />}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href, pathname)

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMobile}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                          collapsed ? 'lg:justify-center lg:px-0' : ''
                        } ${active ? 'bg-sb-active font-semibold' : 'text-sb-fg/80 hover:bg-sb-hover hover:text-sb-fg'}`}
                      >
                        {active && <span aria-hidden className="absolute -left-3 bottom-1.5 top-1.5 w-1 rounded-r-full bg-sb-indicator" />}
                        <Icon name={navIconName(item.href)} className={`h-5 w-5 ${active ? 'text-sb-indicator' : ''}`} />
                        <span className={labelClass}>{item.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </nav>

        <div className="shrink-0 border-t border-sb-border p-3">
          <UserMenu user={user} onLogout={handleLogout} placement="sidebar" compact={collapsed} />
        </div>
      </aside>

      <div
        className="flex min-h-screen flex-col transition-[padding] duration-200 lg:pl-[var(--sidebar-w)]"
        style={{ '--sidebar-w': collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH } as CSSProperties}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center gap-1.5 border-b border-tb-border bg-tb-bg/90 px-3 text-tb-fg backdrop-blur sm:px-4">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Afficher le menu" className={`${BAR_BUTTON} lg:hidden`}>
            <Icon name="menu" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
            title={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
            className={`${BAR_BUTTON} hidden lg:grid`}
          >
            <Icon name="menu" />
          </button>

          <nav aria-label="Raccourcis" className="ml-1 hidden items-center gap-0.5 sm:flex">
            {SHORTCUTS.map((shortcut) => (
              <Link key={shortcut.href} href={shortcut.href} title={shortcut.label} aria-label={shortcut.label} className={SHORTCUT_LINK}>
                <Icon name={shortcut.icon} className="h-[18px] w-[18px]" />
                <span className="hidden whitespace-nowrap md:inline">{shortcut.text}</span>
              </Link>
            ))}
            {STORE_URL && (
              <a
                href={STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Voir la boutique"
                aria-label="Voir la boutique"
                className={SHORTCUT_LINK}
              >
                <Icon name="store" className="h-[18px] w-[18px]" />
                <span className="hidden whitespace-nowrap md:inline">Boutique</span>
              </a>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Ouvrir les réglages d'apparence"
              title="Réglages d'apparence"
              className={BAR_BUTTON}
            >
              <Icon name="sliders" className="h-[18px] w-[18px]" />
            </button>
            <UserMenu user={user} onLogout={handleLogout} placement="topbar" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <AppearanceDrawer open={settingsOpen} onClose={closeSettings} collapsed={collapsed} onCollapsedChange={setCollapsed} />
    </div>
  )
}
