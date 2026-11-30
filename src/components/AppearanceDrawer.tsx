'use client'

import { useEffect, useRef } from 'react'
import {
  ACCENT_PRESETS,
  DEFAULT_APPEARANCE,
  SURFACE_PRESETS,
  isHexColor,
  useAppearance,
  type Appearance,
} from '@/lib/appearance'
import { Icon } from './ui/Icon'

interface SwatchesProps {
  label: string
  value: string
  presets: string[]
  onChange: (hex: string) => void
  /** Draws a visible edge so white / very light swatches stay readable. */
  outlined?: boolean
  size?: 'lg' | 'sm'
}

function Swatches({ label, value, presets, onChange, outlined = false, size = 'sm' }: SwatchesProps) {
  const custom = !presets.some((hex) => hex.toLowerCase() === value.toLowerCase())
  const dimension = size === 'lg' ? 'h-10 w-10' : 'h-8 w-8'

  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2.5">
      {presets.map((hex) => {
        const selected = hex.toLowerCase() === value.toLowerCase()

        return (
          <button
            key={hex}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={hex}
            onClick={() => onChange(hex)}
            style={{ backgroundColor: hex }}
            className={`${dimension} grid place-items-center rounded-full transition-transform hover:scale-110 ${
              selected ? 'ring-2 ring-offset-2 ring-brand-900' : outlined ? 'ring-1 ring-border' : ''
            }`}
          >
            {selected && <Icon name="check" className={`h-4 w-4 ${hex.toLowerCase() === '#ffffff' || hex.toLowerCase() === '#f1f5f9' ? 'text-brand-900' : 'text-white'}`} />}
          </button>
        )
      })}
      <label
        title="Couleur personnalisée"
        className={`${dimension} relative grid cursor-pointer place-items-center rounded-full border border-dashed border-brand-700/50 text-brand-700 transition-transform hover:scale-110 focus-within:outline-2 focus-within:outline-offset-2 ${
          custom ? 'ring-2 ring-offset-2 ring-brand-900' : ''
        }`}
        style={custom ? { backgroundColor: value } : undefined}
      >
        {custom ? <Icon name="check" className="h-4 w-4 text-white mix-blend-difference" /> : <Icon name="plus" className="h-4 w-4" />}
        <input
          type="color"
          aria-label={`${label} : couleur personnalisée`}
          value={value}
          onChange={(event) => isHexColor(event.target.value) && onChange(event.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}

function SectionTitle({ children }: { children: string }) {
  return <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-700">{children}</h3>
}

function DefaultTag() {
  return <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-600">Défaut</span>
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (next: boolean) => void; label: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="leading-tight">
        <p className="text-sm font-medium text-brand-900">{label}</p>
        {hint && <p className="text-xs text-brand-700">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-accent-500' : 'bg-slate-300'}`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  )
}

export interface AppearanceDrawerProps {
  open: boolean
  onClose: () => void
  collapsed: boolean
  onCollapsedChange: (next: boolean) => void
}

/** "Réglages" side panel: active colour, sidebar / top bar backgrounds and layout, saved on this device. */
export function AppearanceDrawer({ open, onClose, collapsed, onCollapsedChange }: AppearanceDrawerProps) {
  const { appearance, update, reset, isDefault } = useAppearance()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    closeRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const surface = (field: 'sidebarBg' | 'topbarBg', label: string) => (
    <div className="py-2">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-sm font-medium text-brand-900">{label}</p>
        {appearance[field] === DEFAULT_APPEARANCE[field] && <DefaultTag />}
      </div>
      <Swatches
        label={label}
        value={appearance[field]}
        presets={SURFACE_PRESETS}
        outlined
        onChange={(hex) => update({ [field]: hex } as Partial<Appearance>)}
      />
    </div>
  )

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`}>
      <div
        onClick={onClose}
        aria-hidden
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
      />
      <aside
        role="dialog"
        aria-label="Réglages"
        aria-modal="true"
        inert={!open}
        className={`absolute inset-y-0 right-0 flex w-full max-w-[22rem] flex-col bg-background shadow-2xl transition-transform duration-200 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-start justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-brand-900">Réglages</h2>
            <p className="mt-1 text-xs text-brand-700">Enregistrés sur cet appareil.</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer les réglages"
            className="grid h-9 w-9 place-items-center rounded-lg text-brand-700 transition-colors hover:bg-surface hover:text-brand-900"
          >
            <Icon name="x" />
          </button>
        </header>

        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
          <section>
            <SectionTitle>Couleur active</SectionTitle>
            <p className="mb-3 text-xs text-brand-700">Titres soulignés, champs de saisie, boutons et barres de défilement.</p>
            <Swatches label="Couleur active" value={appearance.accent} presets={ACCENT_PRESETS} size="lg" onChange={(hex) => update({ accent: hex })} />
          </section>

          <section>
            <SectionTitle>Fonds</SectionTitle>
            {surface('sidebarBg', 'Menu latéral')}
            {surface('topbarBg', 'Barre du haut')}
          </section>

          <section>
            <SectionTitle>Affichage</SectionTitle>
            <div className="hidden lg:block">
              <Toggle checked={collapsed} onChange={onCollapsedChange} label="Menu réduit aux icônes" hint="Grand écran uniquement." />
            </div>
            <p className="text-xs text-brand-700 lg:hidden">Le menu réduit aux icônes est disponible sur grand écran.</p>
          </section>
        </div>

        <footer className="border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={reset}
            disabled={isDefault}
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-brand-700 transition-colors hover:bg-surface hover:text-brand-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span aria-hidden>↺</span> Réinitialiser l&apos;apparence
          </button>
        </footer>
      </aside>
    </div>
  )
}
