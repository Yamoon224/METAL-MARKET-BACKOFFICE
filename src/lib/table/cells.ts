import { formatFcfa } from '@/lib/currency'
import { formatDateTime, formatDay } from '@/lib/format'

/** Money cell: sorted on the raw FCFA amount, displayed formatted. */
export function moneyCell(amount: number) {
  const text = formatFcfa(amount)
  return { value: amount, text, node: text }
}

/** Date cell from an ISO/"YYYY-MM-DD" string: sorted on the raw date, displayed DD/MM/YYYY (with time if asked). */
export function dateCell(iso: string | null | undefined, withTime = false) {
  if (!iso) {
    return null
  }

  const text = withTime ? formatDateTime(iso) : formatDay(iso)
  return { value: iso, text, node: text }
}
