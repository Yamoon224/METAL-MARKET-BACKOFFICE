export type NavGroup = 'pilotage' | 'catalogue' | 'promotions' | 'ventes' | 'administration'

export type NavItem = {
  href: string
  label: string
  group: NavGroup
  /** Hidden from the sidebar unless the connected user has the admin role. */
  adminOnly?: boolean
}

/** Sidebar sections, in display order. */
export const NAV_GROUPS: { id: NavGroup; label: string }[] = [
  { id: 'pilotage', label: 'Pilotage' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'promotions', label: 'Promotions' },
  { id: 'ventes', label: 'Ventes' },
  { id: 'administration', label: 'Administration' },
]

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Tableau de bord', group: 'pilotage' },
  { href: '/produits', label: 'Produits', group: 'catalogue' },
  { href: '/categories', label: 'Catégories', group: 'catalogue' },
  { href: '/ventes-flash', label: 'Ventes flash', group: 'promotions' },
  { href: '/bannieres', label: 'Bannières', group: 'promotions' },
  { href: '/commandes', label: 'Commandes', group: 'ventes' },
  { href: '/devis', label: 'Devis', group: 'ventes' },
  { href: '/factures', label: 'Factures', group: 'ventes' },
  { href: '/parametres', label: 'Paramètres', group: 'administration' },
  { href: '/equipe', label: 'Équipe', group: 'administration', adminOnly: true },
]

/** Nav items the given roles may see (`undefined` while the session is loading: admin-only items stay hidden). */
export function visibleNavItems(roles: readonly string[] | undefined): NavItem[] {
  const isAdmin = roles?.includes('admin') ?? false

  return NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)
}

/** Visible items split by sidebar section; empty sections are dropped. */
export function visibleNavGroups(roles: readonly string[] | undefined) {
  const items = visibleNavItems(roles)

  return NAV_GROUPS.map((group) => ({ ...group, items: items.filter((item) => item.group === group.id) })).filter((group) => group.items.length > 0)
}

/** A nav item is active on its own page and on every page below it (`/produits/5` lights up "Produits"). */
export function isActive(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}
