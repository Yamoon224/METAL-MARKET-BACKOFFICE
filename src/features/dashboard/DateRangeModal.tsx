'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { formatLongDate, formatMonth, formatShortDate, monthGrid, shiftMonth } from '@/lib/calendar'
import type { DateRange } from './types'

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export interface DateRangeModalProps {
  /** Today as YYYY-MM-DD, read by the parent on click (never while rendering, which would break prerendering). */
  today: string
  initial: DateRange | null
  /** Returns an error message when the range is not acceptable, or null to accept it. */
  validate: (from: string, to: string) => string | null
  onApply: (range: DateRange) => void
  onClose: () => void
}

/** Calendar modal to pick a start and an end date: first click sets the start, second the end. */
export function DateRangeModal({ today, initial, validate, onApply, onClose }: DateRangeModalProps) {
  const [from, setFrom] = useState<string | null>(initial?.from ?? null)
  const [to, setTo] = useState<string | null>(initial?.to ?? null)
  const [hover, setHover] = useState<string | null>(null)
  const [month, setMonth] = useState((initial?.from ?? today).slice(0, 7))
  const [error, setError] = useState<string | null>(null)

  const picking = from !== null && to === null
  // While choosing the end, the hovered day previews the range.
  const rangeEnd = picking && hover !== null && hover >= from ? hover : to
  const isLastMonth = month >= today.slice(0, 7)

  function pick(date: string) {
    setError(null)

    if (!picking) {
      setFrom(date)
      setTo(null)
    } else if (date < from) {
      setFrom(date)
    } else {
      setTo(date)
    }
  }

  function handleApply() {
    if (!from || !to) {
      return
    }

    const message = validate(from, to)

    if (message) {
      setError(message)

      return
    }

    onApply({ from, to })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Période personnalisée"
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="button" onClick={handleApply} disabled={!from || !to}>
            Appliquer
          </Button>
        </>
      }
    >
      <div className="mx-auto max-w-sm">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMonth(shiftMonth(month, -1))}
            aria-label="Mois précédent"
            className="grid h-9 w-9 place-items-center rounded-full text-brand-700 transition-colors hover:bg-accent-soft hover:text-accent-600"
          >
            <Icon name="chevron-down" className="h-4 w-4 rotate-90" />
          </button>
          <p aria-live="polite" className="text-sm font-semibold capitalize text-brand-900">
            {formatMonth(month)}
          </p>
          <button
            type="button"
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={isLastMonth}
            aria-label="Mois suivant"
            className="grid h-9 w-9 place-items-center rounded-full text-brand-700 transition-colors hover:bg-accent-soft hover:text-accent-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Icon name="chevron-down" className="h-4 w-4 -rotate-90" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center" role="group" aria-label={formatMonth(month)} onMouseLeave={() => setHover(null)}>
          {WEEKDAYS.map((day, index) => (
            <span key={index} aria-hidden className="pb-1 text-xs font-semibold text-brand-700">
              {day}
            </span>
          ))}

          {monthGrid(month).map(({ date, inMonth }) => {
            const future = date > today
            const isStart = date === from
            const isEnd = date === rangeEnd
            const inRange = from !== null && rangeEnd !== null && date >= from && date <= rangeEnd
            const edge = isStart || isEnd
            const multiDay = from !== null && rangeEnd !== null && rangeEnd !== from

            return (
              <div
                key={date}
                className={`flex justify-center ${inRange && multiDay ? 'bg-accent-soft' : ''} ${isStart && multiDay ? 'rounded-l-full' : ''} ${
                  isEnd && multiDay ? 'rounded-r-full' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={future}
                  aria-label={formatLongDate(date)}
                  aria-pressed={edge}
                  onClick={() => pick(date)}
                  onMouseEnter={() => setHover(date)}
                  className={`h-10 w-10 rounded-full text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
                    edge
                      ? 'bg-accent-500 font-semibold text-white'
                      : inRange
                        ? 'text-accent-600'
                        : inMonth
                          ? 'text-brand-900 hover:bg-accent-soft'
                          : 'text-brand-700/50 hover:bg-accent-soft'
                  }`}
                >
                  {Number(date.slice(8))}
                </button>
              </div>
            )
          })}
        </div>

        <p className="mt-4 rounded-xl bg-surface px-3 py-2 text-center text-sm text-brand-700" aria-live="polite">
          {from && to ? (
            <>
              Du <strong className="text-brand-900">{formatShortDate(from)}</strong> au <strong className="text-brand-900">{formatShortDate(to)}</strong>
            </>
          ) : from ? (
            <>
              Début : <strong className="text-brand-900">{formatShortDate(from)}</strong> — choisissez la date de fin
            </>
          ) : (
            'Choisissez la date de début'
          )}
        </p>

        {error && (
          <p role="alert" className="mt-2 text-center text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
