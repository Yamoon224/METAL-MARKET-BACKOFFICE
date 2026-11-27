import type { SalesDay } from './types'

export interface ChartBar {
  x: number
  y: number
  width: number
  height: number
  date: string
  /** Short axis label (DD/MM), or null when skipped to keep the axis readable. */
  label: string | null
  /** Tooltip text. */
  title: string
}

export interface ChartLayout {
  bars: ChartBar[]
  maxRevenue: number
  /** Gridline values from the baseline (0) to the max, top included. */
  ticks: number[]
}

export interface ChartSize {
  width: number
  height: number
  paddingLeft: number
  paddingBottom: number
  paddingTop: number
}

export const DEFAULT_CHART_SIZE: ChartSize = { width: 720, height: 260, paddingLeft: 56, paddingBottom: 28, paddingTop: 12 }

const MAX_AXIS_LABELS = 10

/** "2026-11-27" -> "27/11". */
export function shortDate(iso: string): string {
  const [, month, day] = iso.split('-')

  return `${day}/${month}`
}

/** Which bar indexes carry an axis label: at most ~10, always the first one. */
export function labelStep(count: number): number {
  return Math.max(1, Math.ceil(count / MAX_AXIS_LABELS))
}

/** Pure geometry for the revenue-per-day bar chart. Bars are scaled on the period's max revenue; an all-zero period yields zero-height bars. */
export function buildChart(days: readonly SalesDay[], size: ChartSize = DEFAULT_CHART_SIZE, format: (amount: number) => string = String): ChartLayout {
  const innerWidth = size.width - size.paddingLeft
  const innerHeight = size.height - size.paddingBottom - size.paddingTop
  const maxRevenue = days.reduce((max, day) => Math.max(max, day.revenue), 0)

  if (days.length === 0) {
    return { bars: [], maxRevenue: 0, ticks: [0] }
  }

  const slot = innerWidth / days.length
  const barWidth = Math.max(1, slot * 0.7)
  const step = labelStep(days.length)
  const baseline = size.paddingTop + innerHeight

  const bars = days.map((day, index) => {
    const height = maxRevenue === 0 ? 0 : (day.revenue / maxRevenue) * innerHeight

    return {
      x: size.paddingLeft + index * slot + (slot - barWidth) / 2,
      y: baseline - height,
      width: barWidth,
      height,
      date: day.date,
      label: index % step === 0 ? shortDate(day.date) : null,
      title: `${shortDate(day.date)} : ${format(day.revenue)} (${day.orders} commande${day.orders > 1 ? 's' : ''})`,
    }
  })

  const ticks = maxRevenue === 0 ? [0] : [0, maxRevenue / 2, maxRevenue].map(Math.round)

  return { bars, maxRevenue, ticks }
}

/** Y coordinate of a gridline for a tick value, matching `buildChart`'s scale. */
export function tickY(tick: number, maxRevenue: number, size: ChartSize = DEFAULT_CHART_SIZE): number {
  const innerHeight = size.height - size.paddingBottom - size.paddingTop
  const baseline = size.paddingTop + innerHeight

  return maxRevenue === 0 ? baseline : baseline - (tick / maxRevenue) * innerHeight
}
