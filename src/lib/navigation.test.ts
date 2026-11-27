import { describe, expect, it } from 'vitest'
import { isActive, NAV_ITEMS } from './navigation'

describe('isActive', () => {
  it('matches the exact path', () => {
    expect(isActive('/produits', '/produits')).toBe(true)
  })

  it('matches a nested path', () => {
    expect(isActive('/produits', '/produits/5')).toBe(true)
  })

  it('does not match a sibling path with a shared prefix', () => {
    expect(isActive('/produits', '/produits-import')).toBe(false)
  })

  it('does not match an unrelated path', () => {
    expect(isActive('/produits', '/commandes')).toBe(false)
  })
})

describe('NAV_ITEMS', () => {
  it('has a unique href per item', () => {
    const hrefs = NAV_ITEMS.map((item) => item.href)
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })
})
