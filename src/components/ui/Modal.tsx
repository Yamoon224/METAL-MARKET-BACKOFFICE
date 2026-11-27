'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'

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
    // without its `open` attribute is hidden by the UA stylesheet — fall back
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
      className="m-0 h-dvh max-h-dvh w-screen max-w-none bg-transparent p-0 backdrop:bg-black/50 sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:max-w-none"
    >
      {open && (
        <div className={`mx-auto flex h-full w-full flex-col bg-background sm:max-h-[90dvh] sm:rounded-xl sm:shadow-xl ${WIDTH[size]}`}>
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 id={titleId} className="text-lg font-semibold text-brand-900">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="grid h-9 w-9 place-items-center rounded-full text-xl hover:bg-surface"
            >
              ×
            </button>
          </header>
          <div className="flex-1 overflow-y-auto p-4">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-4 py-3">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
