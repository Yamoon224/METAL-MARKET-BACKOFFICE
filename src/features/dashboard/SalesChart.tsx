import { formatFcfa } from '@/lib/currency'
import { buildChart, DEFAULT_CHART_SIZE, tickY } from './chart'
import type { SalesDay } from './types'

/** Dependency-free SVG bar chart of revenue per day. */
export function SalesChart({ days, revenueTotal }: { days: SalesDay[]; revenueTotal: number }) {
  const size = DEFAULT_CHART_SIZE
  const { bars, maxRevenue, ticks } = buildChart(days, size, formatFcfa)
  const baseline = tickY(0, maxRevenue, size)

  return (
    <svg
      viewBox={`0 0 ${size.width} ${size.height}`}
      role="img"
      aria-label={`Chiffre d'affaires par jour sur ${days.length} jours, total ${formatFcfa(revenueTotal)}`}
      className="h-auto w-full"
    >
      {ticks.map((tick) => {
        const y = tickY(tick, maxRevenue, size)

        return (
          <g key={tick}>
            <line x1={size.paddingLeft} x2={size.width} y1={y} y2={y} className="stroke-border" strokeWidth="1" />
            <text x={size.paddingLeft - 6} y={y + 4} textAnchor="end" className="fill-brand-700 text-[10px]">
              {tick}
            </text>
          </g>
        )
      })}

      {bars.map((bar) => (
        <g key={bar.date}>
          <rect x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx="2" className="fill-accent-500">
            <title>{bar.title}</title>
          </rect>
          {bar.label && (
            <text x={bar.x + bar.width / 2} y={baseline + 16} textAnchor="middle" className="fill-brand-700 text-[10px]">
              {bar.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}
