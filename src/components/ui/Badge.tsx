import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export interface BadgeProps {
  tone?: 'accent' | 'neutral' | 'success' | 'danger'
  children: ReactNode
  className?: string
}

const TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  accent: 'bg-accent-soft text-accent-600 ring-1 ring-inset ring-accent-500/25',
  neutral: 'bg-slate-100 text-brand-800 ring-1 ring-inset ring-slate-200',
  success: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  danger: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
