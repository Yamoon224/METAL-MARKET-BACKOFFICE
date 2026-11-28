'use client'

import { useState, type InputHTMLAttributes } from 'react'
import { Icon } from './Icon'

export type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

/** Password field with an eye button to show or hide what is typed. */
export function PasswordInput({ className = '', ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`w-full rounded-md border border-border py-2 pl-3 pr-10 ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Masquer' : 'Afficher'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-brand-700 hover:text-brand-900"
      >
        <Icon name={visible ? 'eye-off' : 'eye'} className="h-4 w-4" />
      </button>
    </div>
  )
}
