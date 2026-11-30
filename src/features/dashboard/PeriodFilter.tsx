'use client'

import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { formatShortDate, inclusiveSpan } from '@/lib/calendar'
import { DateRangeModal } from './DateRangeModal'
import { PERIODS, type DashboardRange } from './types'

const MAX_RANGE_DAYS = 366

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

  return inclusiveSpan(from, to) > MAX_RANGE_DAYS ? `La période ne peut pas dépasser ${MAX_RANGE_DAYS} jours.` : null
}

export interface PeriodFilterProps {
  value: DashboardRange
  onChange: (range: DashboardRange) => void
}

/** Preset periods (7 / 30 / 90 days) plus a custom range chosen in a calendar modal. */
export function PeriodFilter({ value, onChange }: PeriodFilterProps) {
  // Set on click only: reading the clock while rendering would break static prerendering.
  const [calendarToday, setCalendarToday] = useState<string | null>(null)
  const custom = typeof value === 'object'

  const pill = (active: boolean) =>
    `h-[38px] rounded-full border px-3.5 text-sm transition-colors ${
      active
        ? 'border-accent-500 bg-accent-soft font-semibold text-accent-600'
        : 'border-border bg-background text-brand-700 hover:border-accent-400 hover:text-brand-900'
    }`

  return (
    <>
      <div role="group" aria-label="Période" className="flex flex-wrap gap-2">
        {PERIODS.map((period) => (
          <button key={period} type="button" aria-pressed={value === period} onClick={() => onChange(period)} className={pill(value === period)}>
            {period} jours
          </button>
        ))}
        <button
          type="button"
          aria-pressed={custom}
          aria-haspopup="dialog"
          onClick={() => setCalendarToday(toDateInput(new Date()))}
          className={`inline-flex items-center gap-2 ${pill(custom)}`}
        >
          <Icon name="calendar" className="h-4 w-4" />
          {custom ? `${formatShortDate(value.from)} – ${formatShortDate(value.to)}` : 'Personnalisé'}
        </button>
      </div>

      {calendarToday !== null && (
        <DateRangeModal
          today={calendarToday}
          initial={custom ? value : null}
          validate={(from, to) => validateRange(from, to, calendarToday)}
          onApply={(range) => {
            setCalendarToday(null)
            onChange(range)
          }}
          onClose={() => setCalendarToday(null)}
        />
      )}
    </>
  )
}
