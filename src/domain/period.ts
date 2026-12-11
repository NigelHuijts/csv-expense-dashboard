import type { Transaction } from './types'

export type PeriodGranularity = 'day' | 'week' | 'month'

export type PeriodSelection = {
  from: string
  to: string
  granularity: PeriodGranularity
}

export type PeriodBucket = {
  key: string
  label: string
  shortLabel: string
  deposits: number
  withdrawals: number
  net: number
}

export const PERIOD_GRANULARITY_LABELS: Record<PeriodGranularity, string> = {
  day: 'dag',
  week: 'week',
  month: 'maand',
}

export function filterTransactionsByPeriod(transactions: Transaction[], period: PeriodSelection) {
  if (period.from && period.to && period.from > period.to) return []
  return transactions.filter((transaction) =>
    (!period.from || transaction.date >= period.from) &&
    (!period.to || transaction.date <= period.to),
  )
}

export function getPeriodKey(dateValue: string, granularity: PeriodGranularity) {
  if (granularity === 'month') return dateValue.slice(0, 7)
  if (granularity === 'day') return dateValue

  const date = new Date(`${dateValue}T12:00:00`)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getIsoWeek(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  const thursday = new Date(Date.UTC(year, month - 1, day))
  thursday.setUTCDate(thursday.getUTCDate() + 3)
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return { week, year: thursday.getUTCFullYear() }
}

export function getPeriodLabels(key: string, granularity: PeriodGranularity) {
  if (granularity === 'week') {
    const { week, year } = getIsoWeek(key)
    return {
      label: `Week ${week}, ${year}`,
      shortLabel: `W${String(week).padStart(2, '0')} '${String(year).slice(-2)}`,
    }
  }

  const date = new Date(`${granularity === 'month' ? `${key}-15` : key}T12:00:00`)
  const label = granularity === 'month'
    ? new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(date)
    : new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long' }).format(date)
  const shortLabel = granularity === 'month'
    ? new Intl.DateTimeFormat('nl-NL', { month: 'short', year: '2-digit' }).format(date)
    : new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: '2-digit' }).format(date)
  return { label, shortLabel }
}
