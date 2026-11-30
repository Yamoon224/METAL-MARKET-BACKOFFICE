/** Calendar helpers on `YYYY-MM-DD` strings (no timezone maths: everything goes through UTC). */

export interface CalendarDay {
  date: string
  /** False for the leading/trailing days that belong to the neighbouring months. */
  inMonth: boolean
}

const DAY_MS = 86_400_000

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function toIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`
}

function toUtc(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`)
}

function fromUtc(date: Date): string {
  return toIso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

export function addDays(iso: string, count: number): string {
  return fromUtc(new Date(toUtc(iso).getTime() + count * DAY_MS))
}

/** Number of days from `from` to `to`, both ends included. */
export function inclusiveSpan(from: string, to: string): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS) + 1
}

/** Moves a `YYYY-MM` month key by `delta` months. */
export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const index = year * 12 + (monthNumber - 1) + delta

  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

/** Six Monday-first weeks (42 days) covering the `YYYY-MM` month. */
export function monthGrid(month: string): CalendarDay[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const first = toIso(year, monthNumber - 1, 1)
  // getUTCDay: 0 = Sunday. Monday-first offset of the 1st:
  const offset = (toUtc(first).getUTCDay() + 6) % 7
  const start = addDays(first, -offset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index)

    return { date, inMonth: date.startsWith(month) }
  })
}

const FULL_DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const MONTH_TITLE = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "15 novembre 2026". */
export function formatLongDate(iso: string): string {
  return FULL_DATE.format(toUtc(iso))
}

/** "novembre 2026". */
export function formatMonth(month: string): string {
  return MONTH_TITLE.format(toUtc(`${month}-01`))
}

/** "15/11/2026". */
export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split('-')

  return `${day}/${month}/${year}`
}
