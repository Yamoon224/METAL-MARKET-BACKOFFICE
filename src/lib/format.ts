const DATE_TIME = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Abidjan',
  dateStyle: 'short',
  timeStyle: 'short',
})

/** "2026-11-27T10:05:00Z" -> "27/11/2026 10:05". Returns the raw input if it isn't a valid date. */
export function formatDateTime(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? iso : DATE_TIME.format(time).replace(',', '')
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})/

/** "2026-11-27..." -> "27/11/2026", reading the date part only (no timezone shift). */
export function formatDay(iso: string): string {
  const match = DATE_ONLY.exec(iso)
  if (!match) {
    return iso
  }

  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}
