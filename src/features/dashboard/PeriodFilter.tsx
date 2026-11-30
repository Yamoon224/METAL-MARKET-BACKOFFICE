import { PERIODS, type Period } from './types'

export function PeriodFilter({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  return (
    <div role="group" aria-label="Période" className="flex flex-wrap gap-2">
      {PERIODS.map((period) => (
        <button
          key={period}
          type="button"
          aria-pressed={period === value}
          onClick={() => onChange(period)}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
            period === value
              ? 'border-accent-500 bg-accent-soft font-semibold text-accent-600'
              : 'border-border bg-background text-brand-700 hover:border-accent-400 hover:text-brand-900'
          }`}
        >
          {period} jours
        </button>
      ))}
    </div>
  )
}
