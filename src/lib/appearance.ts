import { useEffect, useSyncExternalStore } from 'react'

/** User-chosen look of the back-office, saved on this device only. */
export interface Appearance {
  accent: string
  sidebarBg: string
  topbarBg: string
}

export const DEFAULT_APPEARANCE: Appearance = { accent: '#ea580c', sidebarBg: '#ffffff', topbarBg: '#ffffff' }

export const ACCENT_PRESETS = ['#c8102e', '#3f7d20', '#2563eb', '#4f46e5', '#9333ea', '#e11d48', '#c2410c', '#b45309', '#0f766e', '#475569']
export const SURFACE_PRESETS = ['#ffffff', '#f1f5f9', '#1e293b', '#0f172a', '#14532d', '#7f1d1d', '#1d4ed8']

const STORAGE_KEY = 'mm-appearance'
const VARS_KEY = 'mm-appearance-vars'
const EVENT = 'mm-appearance-change'

const HEX = /^#[0-9a-f]{6}$/i

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value)
}

/** Perceived-luminance test deciding whether text on this background must be light. */
export function isDark(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55
}

function surfaceVars(prefix: 'sb' | 'tb', bg: string): Record<string, string> {
  const dark = isDark(bg)

  return {
    [`--${prefix}-bg`]: bg,
    [`--${prefix}-fg`]: dark ? '#ffffff' : '#0f172a',
    [`--${prefix}-muted`]: dark ? 'rgba(255,255,255,0.65)' : '#64748b',
    [`--${prefix}-hover`]: dark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.06)',
    [`--${prefix}-border`]: dark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    [`--${prefix}-active`]: dark ? 'rgba(255,255,255,0.14)' : `color-mix(in srgb, var(--accent) 12%, transparent)`,
    [`--${prefix}-indicator`]: dark ? 'color-mix(in srgb, var(--accent) 55%, white)' : 'var(--accent)',
  }
}

/** CSS custom properties that carry an appearance (consumed by globals.css). */
export function appearanceVars(appearance: Appearance): Record<string, string> {
  return { '--accent': appearance.accent, ...surfaceVars('sb', appearance.sidebarBg), ...surfaceVars('tb', appearance.topbarBg) }
}

function parse(raw: string | null): Appearance {
  try {
    const data = raw ? JSON.parse(raw) : null

    return {
      accent: isHexColor(data?.accent) ? data.accent : DEFAULT_APPEARANCE.accent,
      sidebarBg: isHexColor(data?.sidebarBg) ? data.sidebarBg : DEFAULT_APPEARANCE.sidebarBg,
      topbarBg: isHexColor(data?.topbarBg) ? data.topbarBg : DEFAULT_APPEARANCE.topbarBg,
    }
  } catch {
    return DEFAULT_APPEARANCE
  }
}

function applyVars(vars: Record<string, string>) {
  for (const [name, value] of Object.entries(vars)) {
    document.documentElement.style.setProperty(name, value)
  }
}

let cachedRaw: string | null | undefined
let cached: Appearance = DEFAULT_APPEARANCE

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function snapshot(): Appearance {
  const raw = readRaw()

  if (raw !== cachedRaw) {
    cachedRaw = raw
    cached = parse(raw)
  }

  return cached
}

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(EVENT, callback)

  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(EVENT, callback)
  }
}

function save(next: Appearance | null) {
  try {
    if (next) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      window.localStorage.setItem(VARS_KEY, JSON.stringify(appearanceVars(next)))
    } else {
      window.localStorage.removeItem(STORAGE_KEY)
      window.localStorage.removeItem(VARS_KEY)
    }
  } catch {
    // Storage unavailable (private mode): the choice applies for this visit only.
  }
  applyVars(appearanceVars(next ?? DEFAULT_APPEARANCE))
  window.dispatchEvent(new Event(EVENT))
}

/**
 * Runs before first paint (inlined in <head>) so a saved look never flashes the default one.
 * Kept dependency-free: it only replays the precomputed variables.
 */
export const APPEARANCE_BOOT_SCRIPT = `try{var v=JSON.parse(localStorage.getItem('${VARS_KEY}')||'null');if(v){var s=document.documentElement.style;for(var k in v)s.setProperty(k,v[k])}}catch(e){}`

export function useAppearance() {
  const appearance = useSyncExternalStore(subscribe, snapshot, () => DEFAULT_APPEARANCE)

  useEffect(() => {
    applyVars(appearanceVars(appearance))
  }, [appearance])

  return {
    appearance,
    update: (patch: Partial<Appearance>) => save({ ...appearance, ...patch }),
    reset: () => save(null),
    isDefault: appearance.accent === DEFAULT_APPEARANCE.accent && appearance.sidebarBg === DEFAULT_APPEARANCE.sidebarBg && appearance.topbarBg === DEFAULT_APPEARANCE.topbarBg,
  }
}
