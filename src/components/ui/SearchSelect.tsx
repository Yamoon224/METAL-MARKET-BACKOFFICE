'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from './Icon'

export interface SelectOption {
  value: string
  label: string
}

export interface SearchSelectProps {
  /** Lets a `<label htmlFor>` point at the trigger button. */
  id?: string
  value: string
  onChange: (value: string) => void
  options: readonly SelectOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  disabled?: boolean
  required?: boolean
  className?: string
  'aria-label'?: string
}

const POPOVER_MAX_HEIGHT = 288

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/**
 * Searchable replacement for `<select>`: a combobox button that opens a popover with a search
 * field and a keyboard-navigable listbox (↑ ↓ Home End Enter Escape).
 */
export function SearchSelect({
  id,
  value,
  onChange,
  options,
  placeholder = 'Choisir…',
  searchPlaceholder = 'Rechercher…',
  emptyMessage = 'Aucun résultat',
  disabled = false,
  required = false,
  className = '',
  'aria-label': ariaLabel,
}: SearchSelectProps) {
  const listId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const [position, setPosition] = useState<{ top?: number; bottom?: number; left: number; width: number }>({ left: 0, width: 0 })

  const selected = options.find((option) => option.value === value)
  const filtered = useMemo(() => {
    const needle = normalize(query.trim())

    return needle ? options.filter((option) => normalize(option.label).includes(needle)) : options
  }, [options, query])

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()

    if (!rect) {
      return
    }

    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < Math.min(POPOVER_MAX_HEIGHT, 220) && rect.top > spaceBelow

    setPosition(
      openUp
        ? { bottom: window.innerHeight - rect.top + 4, left: rect.left, width: rect.width }
        : { top: rect.bottom + 4, left: rect.left, width: rect.width },
    )
  }, [])

  const close = useCallback((returnFocus = true) => {
    setOpen(false)
    setQuery('')
    if (returnFocus) {
      triggerRef.current?.focus()
    }
  }, [])

  function openPopover() {
    if (disabled) {
      return
    }

    place()
    setHighlight(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }

  function choose(option: SelectOption) {
    onChange(option.value)
    close()
  }

  useEffect(() => {
    if (!open) {
      return
    }

    searchRef.current?.focus()

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node

      if (!popoverRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        close(false)
      }
    }

    function handleViewportChange(event: Event) {
      // Scrolling inside the list itself must not close it.
      if (event.type === 'scroll' && popoverRef.current?.contains(event.target as Node)) {
        return
      }

      place()
    }

    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
    }
  }, [open, close, place])

  useEffect(() => {
    if (open) {
      popoverRef.current?.querySelector('[data-highlighted="true"]')?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [open, highlight])

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openPopover()
    }
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlight((current) => Math.min(filtered.length - 1, current + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight((current) => Math.max(0, current - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setHighlight(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setHighlight(Math.max(0, filtered.length - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (filtered[highlight]) {
        choose(filtered[highlight])
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Tab') {
      close(false)
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openPopover())}
        onKeyDown={handleTriggerKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-full border border-accent-500 bg-background px-4 py-2 text-left text-sm outline-none transition-colors focus:border-accent-500 focus-visible:ring-2 focus-visible:ring-accent-500/30 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <span className={`truncate ${selected ? 'text-brand-900' : 'text-brand-700/70'}`}>{selected ? selected.label : placeholder}</span>
        <Icon name="chevron-down" className={`h-4 w-4 text-brand-700 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          ref={popoverRef}
          style={{ ...position, maxHeight: POPOVER_MAX_HEIGHT }}
          className="fixed z-[100] flex min-w-44 flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
        >
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Icon name="search" className="h-4 w-4 text-brand-700" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setHighlight(0)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={searchPlaceholder}
              aria-label="Rechercher dans la liste"
              aria-controls={listId}
              className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-brand-700/60"
            />
          </div>
          <ul id={listId} role="listbox" className="overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-brand-700">{emptyMessage}</li>
            ) : (
              filtered.map((option, index) => {
                const isSelected = option.value === value

                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                    data-highlighted={index === highlight}
                    onPointerEnter={() => setHighlight(index)}
                    onClick={() => choose(option)}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm ${
                      index === highlight ? 'bg-surface' : ''
                    } ${isSelected ? 'font-semibold text-brand-900' : 'text-brand-900'}`}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && <Icon name="check" className="h-4 w-4 text-accent-500" />}
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </>
  )
}
