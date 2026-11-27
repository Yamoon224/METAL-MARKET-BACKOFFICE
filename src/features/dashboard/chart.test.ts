import { describe, expect, it } from 'vitest'
import { buildChart, labelStep, shortDate, tickY, type ChartSize } from './chart'

const SIZE: ChartSize = { width: 200, height: 120, paddingLeft: 20, paddingBottom: 20, paddingTop: 0 }

const day = (date: string, revenue: number, orders = 1) => ({ date, revenue, orders })

describe('shortDate', () => {
  it('formats an ISO day as DD/MM', () => {
    expect(shortDate('2026-11-27')).toBe('27/11')
  })
})

describe('labelStep', () => {
  it('labels every bar for short periods', () => {
    expect(labelStep(7)).toBe(1)
  })

  it('skips labels for long periods to keep ~10 on the axis', () => {
    expect(labelStep(30)).toBe(3)
    expect(labelStep(90)).toBe(9)
  })
})

describe('buildChart', () => {
  it('scales bar heights on the max revenue', () => {
    const { bars, maxRevenue } = buildChart([day('2026-11-01', 100), day('2026-11-02', 50), day('2026-11-03', 0)], SIZE)

    expect(maxRevenue).toBe(100)
    expect(bars[0].height).toBe(100)
    expect(bars[1].height).toBe(50)
    expect(bars[2].height).toBe(0)
    expect(bars[0].y + bars[0].height).toBe(100)
  })

  it('lays bars out left to right inside the plot area', () => {
    const { bars } = buildChart([day('2026-11-01', 1), day('2026-11-02', 1)], SIZE)

    expect(bars[0].x).toBeGreaterThanOrEqual(SIZE.paddingLeft)
    expect(bars[1].x).toBeGreaterThan(bars[0].x)
    expect(bars[1].x + bars[1].width).toBeLessThanOrEqual(SIZE.width)
  })

  it('gives zero-height bars and a single tick for an all-zero period', () => {
    const { bars, maxRevenue, ticks } = buildChart([day('2026-11-01', 0, 0), day('2026-11-02', 0, 0)], SIZE)

    expect(maxRevenue).toBe(0)
    expect(bars.every((bar) => bar.height === 0)).toBe(true)
    expect(ticks).toEqual([0])
  })

  it('returns an empty layout for no data', () => {
    expect(buildChart([], SIZE)).toEqual({ bars: [], maxRevenue: 0, ticks: [0] })
  })

  it('builds tooltips with the formatted amount and a pluralized order count', () => {
    const { bars } = buildChart([day('2026-11-01', 1000, 1), day('2026-11-02', 2000, 3)], SIZE, (n) => `${n} F`)

    expect(bars[0].title).toBe('01/11 : 1000 F (1 commande)')
    expect(bars[1].title).toBe('02/11 : 2000 F (3 commandes)')
  })

  it('only labels every Nth bar', () => {
    const days = Array.from({ length: 30 }, (_, i) => day(`2026-11-${String(i + 1).padStart(2, '0')}`, 1))
    const { bars } = buildChart(days, SIZE)

    expect(bars[0].label).toBe('01/11')
    expect(bars[1].label).toBeNull()
    expect(bars[3].label).toBe('04/11')
  })

  it('produces baseline, half and max ticks', () => {
    expect(buildChart([day('2026-11-01', 1000)], SIZE).ticks).toEqual([0, 500, 1000])
  })
})

describe('tickY', () => {
  it('maps the max tick to the top and 0 to the baseline', () => {
    expect(tickY(1000, 1000, SIZE)).toBe(0)
    expect(tickY(0, 1000, SIZE)).toBe(100)
  })

  it('maps everything to the baseline when there is no revenue', () => {
    expect(tickY(0, 0, SIZE)).toBe(100)
  })
})
