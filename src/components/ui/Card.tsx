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
  md: 'p-4',
}

export function Card({ children, padding = 'md', className }: CardProps) {
  return (
    <div
      className={clsx(
        'rounded-lg border border-border bg-background',
        PADDING_CLASSES[padding],
        className,
      )}
    >
      {children}
    </div>
  )
}
