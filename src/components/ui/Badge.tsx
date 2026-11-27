import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export interface BadgeProps {
  tone?: 'accent' | 'neutral' | 'success' | 'danger'
  children: ReactNode
  className?: string
}

const TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  accent: 'bg-accent-500 text-white',
  neutral: 'bg-surface text-brand-900 border border-border',
  success: 'bg-emerald-100 text-emerald-800',
  danger: 'bg-red-100 text-red-800',
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
