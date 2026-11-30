'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { PERIODS, type DashboardRange, type DateRange, type Period } from './types'

const MAX_RANGE_DAYS = 366
const DAY_MS = 86_400_000

const DATE_INPUT = 'rounded-full border border-accent-500 bg-background px-4 py-2 text-sm'

/** Local calendar day as YYYY-MM-DD (not UTC, so "today" matches the user's clock). */
export function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

/** Error message for a custom range, or null when it can be applied. */
export function validateRange(from: string, to: string, today?: string): string | null {
  if (!from || !to) {
    return 'Renseignez les deux dates.'
  }

  if (today && to > today) {
    return 'La date de fin ne peut pas être dans le futur.'
  }

  if (from > to) {
    return 'La date de début doit précéder la date de fin.'
  }

  const span = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS + 1

  return span > MAX_RANGE_DAYS ? `La période ne peut pas dépasser ${MAX_RANGE_DAYS} jours.` : null
}

export interface PeriodFilterProps {
  value: DashboardRange
  onChange: (range: DashboardRange) => void
}

/** Preset periods (7 / 30 / 90 days) plus a custom "Du … Au …" date range. */
export function PeriodFilter({ value, onChange }: PeriodFilterProps) {
  const custom = typeof value === 'object'
  const [from, setFrom] = useState(custom ? value.from : '')
  const [to, setTo] = useState(custom ? value.to : '')
  const [error, setError] = useState<string | null>(null)

  function pickPreset(period: Period) {
    setError(null)
    onChange(period)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Read the clock on submit only: calling `new Date()` while rendering breaks static prerendering.
    const message = validateRange(from, to, toDateInput(new Date()))

    setError(message)
    if (!message) {
      const range: DateRange = { from, to }
      onChange(range)
    }
  }

  return (
    <div className="flex flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap items-end gap-3">
        <form onSubmit={handleSubmit} noValidate aria-label="Période personnalisée" className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-brand-700">
            Du
            <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} className={DATE_INPUT} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-brand-700">
            Au
            <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className={DATE_INPUT} />
          </label>
          <Button type="submit" className="h-[38px]">
            <Icon name="filter" className="h-4 w-4 text-accent-600" />
            Appliquer
          </Button>
        </form>

        <div role="group" aria-label="Période" className="flex flex-wrap gap-2">
          {PERIODS.map((period) => {
            const active = value === period

            return (
              <button
                key={period}
                type="button"
                aria-pressed={active}
                onClick={() => pickPreset(period)}
                className={`h-[38px] rounded-full border px-3.5 text-sm transition-colors ${
                  active
                    ? 'border-accent-500 bg-accent-soft font-semibold text-accent-600'
                    : 'border-border bg-background text-brand-700 hover:border-accent-400 hover:text-brand-900'
                }`}
              >
                {period} jours
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
