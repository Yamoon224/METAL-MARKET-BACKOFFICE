import { Button } from '@/components/ui/Button'
import { PERIODS, type Period } from './types'

export function PeriodFilter({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  return (
    <div role="group" aria-label="Période" className="flex gap-2">
      {PERIODS.map((period) => (
        <Button
          key={period}
          size="sm"
          variant={period === value ? 'primary' : 'secondary'}
          aria-pressed={period === value}
          onClick={() => onChange(period)}
        >
          {period} jours
        </Button>
      ))}
    </div>
  )
}
