import { clsx } from 'clsx'
import type { ReactNode } from 'react'

export interface CardProps {
  children: ReactNode
  padding?: 'none' | 'sm' | 'md'
  className?: string
}

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
}

export function Card({ children, padding = 'md', className }: CardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl border border-border bg-background shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        PADDING_CLASSES[padding],
        className,
      )}
    >
      {children}
    </div>
  )
}
