import { clsx } from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md'
  children: ReactNode
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'border border-accent-500 bg-gradient-to-r from-accent-500/55 to-transparent font-semibold text-brand-900 hover:from-accent-500/75 disabled:opacity-60',
  secondary:
    'bg-background text-brand-900 border border-border hover:border-accent-500 hover:bg-accent-soft hover:text-accent-600 disabled:text-brand-700 disabled:hover:border-border disabled:hover:bg-background',
  danger:
    'border border-red-500 bg-gradient-to-r from-red-500/50 to-transparent font-semibold text-red-900 hover:from-red-500/70 disabled:opacity-60',
}

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-3.5 py-1.5 text-sm',
  md: 'px-5 py-2 text-sm',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
