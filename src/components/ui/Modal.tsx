'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  /** Footer buttons (confirm, cancel…). */
  footer?: ReactNode
  size?: 'md' | 'lg' | 'xl'
}

const WIDTH: Record<NonNullable<ModalProps['size']>, string> = {
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
}

/**
 * Accessible modal built on the native <dialog> element: the backdrop becomes inert, focus stays
 * inside, Escape closes it and focus returns to the triggering element automatically.
 */
export function Modal({ open, onClose, title, children, footer, size = 'lg' }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) {
      return
    }

    // jsdom (used in tests) doesn't implement showModal/close, and a <dialog>
    // without its `open` attribute is hidden by the UA stylesheet - fall back
    // to toggling the attribute directly so content stays queryable in tests.
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal()
      } else {
        dialog.setAttribute('open', '')
      }
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close()
      } else {
        dialog.removeAttribute('open')
      }
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className="m-0 h-dvh max-h-dvh w-screen max-w-none bg-transparent p-0 backdrop:bg-slate-900/50 backdrop:backdrop-blur-[2px] sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:max-w-none"
    >
      {open && (
        <div className={`mx-auto flex h-full w-full flex-col bg-background sm:max-h-[90dvh] overflow-hidden sm:rounded-2xl sm:shadow-2xl ${WIDTH[size]}`}>
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 id={titleId} className="text-lg font-semibold text-brand-900">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="grid h-9 w-9 place-items-center rounded-full text-brand-700 transition-colors hover:bg-surface hover:text-brand-900"
            >
              <Icon name="x" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
          {footer && <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-surface px-5 py-3.5">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
