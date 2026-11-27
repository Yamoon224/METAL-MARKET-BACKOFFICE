export type NavItem = {
  href: string
  label: string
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
]

/** A nav item is active on its own page and on every page below it (`/produits/5` lights up "Produits"). */
export function isActive(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}
