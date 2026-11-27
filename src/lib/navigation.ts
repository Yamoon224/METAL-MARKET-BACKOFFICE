export type NavItem = {
  href: string
  label: string
  /** Hidden from the sidebar unless the connected user has the admin role. */
  adminOnly?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Tableau de bord' },
  { href: '/produits', label: 'Produits' },
  { href: '/categories', label: 'Catégories' },
  { href: '/ventes-flash', label: 'Ventes flash' },
  { href: '/bannieres', label: 'Bannières' },
  { href: '/commandes', label: 'Commandes' },
  { href: '/devis', label: 'Devis' },
  { href: '/parametres', label: 'Paramètres' },
  { href: '/equipe', label: 'Équipe', adminOnly: true },
]

/** Nav items the given roles may see (`undefined` while the session is loading: admin-only items stay hidden). */
export function visibleNavItems(roles: readonly string[] | undefined): NavItem[] {
  const isAdmin = roles?.includes('admin') ?? false

  return NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)
}

/** A nav item is active on its own page and on every page below it (`/produits/5` lights up "Produits"). */
export function isActive(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}
