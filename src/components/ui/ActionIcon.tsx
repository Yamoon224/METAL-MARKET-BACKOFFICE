import { clsx } from 'clsx'
import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconName } from './Icon'

export interface ActionIconProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  tone?: 'neutral' | 'danger'
}

const TONE_CLASSES: Record<NonNullable<ActionIconProps['tone']>, string> = {
  neutral: 'text-brand-700 hover:bg-surface hover:text-brand-900',
  danger: 'text-red-600 hover:bg-red-50 hover:text-red-700',
}

/** Icon-only button for row actions (edit, delete, view…) in a DataTable. */
export function ActionIcon({ icon, label, tone = 'neutral', className, ...rest }: ActionIconProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        'inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        TONE_CLASSES[tone],
        className,
      )}
      {...rest}
    >
      <Icon name={icon} className="h-4 w-4" />
    </button>
  )
}
