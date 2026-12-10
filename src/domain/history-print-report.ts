import type {
  CashEntry,
  CashSummary,
} from './cash-day-summary'
import {
  fillDailyTotals,
  type DailyTotal,
  type HistoryPeriod,
} from './period-navigation'

export interface PrintDailyClose {
  closedAt: string | null
  openingCashCents: number
  countedCashCents: number | null
  expectedCashCents: number | null
  differenceCents: number | null
}

export interface PrintSubperiodTotal {
  key: string
  from: string
  to: string
  salesCents: number
  expensesCents: number
  netCents: number
}

export interface HistoryPrintReportData {
  period: HistoryPeriod
  from: string
  to: string
  issuedAt: string
  summary: CashSummary
  dailyTotals: DailyTotal[]
  subperiodTotals: PrintSubperiodTotal[]
  entries: CashEntry[]
  dailyClose: PrintDailyClose | null
  hasTruncatedMovements: boolean
}

interface PrepareHistoryPrintReportInput {
  period: HistoryPeriod
  from: string
  to: string
  issuedAt: string
  summary: CashSummary
  dailyTotals: Omit<DailyTotal, 'netCents'>[]
  entries: CashEntry[]
  totalEntries: number
  dailyClose: PrintDailyClose | null
}

export function prepareHistoryPrintReport({
  period,
  from,
  to,
  issuedAt,
  summary,
  dailyTotals,
  entries,
  totalEntries,
  dailyClose,
}: PrepareHistoryPrintReportInput): HistoryPrintReportData {
  const completeDailyTotals = fillDailyTotals({
    from,
    to,
    totals: dailyTotals,
  })
  const activeEntries =
    period === 'hoy' || period === 'semana'
      ? entries.filter((entry) => !entry.voided_at)
      : []

  return {
    period,
    from,
    to,
    issuedAt,
    summary,
    dailyTotals: completeDailyTotals,
    subperiodTotals: buildSubperiodTotals({
      period,
      totals: completeDailyTotals,
    }),
    entries: activeEntries,
    dailyClose: period === 'hoy' ? dailyClose : null,
    hasTruncatedMovements:
      activeEntries.length > 0 && totalEntries > entries.length,
  }
}

function buildSubperiodTotals({
  period,
  totals,
}: {
  period: HistoryPeriod
  totals: DailyTotal[]
}): PrintSubperiodTotal[] {
  if (period !== 'mes' && period !== 'anio') return []

  const groups = new Map<string, PrintSubperiodTotal>()

  for (const total of totals) {
    const key =
      period === 'mes'
        ? getIsoWeekStart(total.businessDate)
        : total.businessDate.slice(0, 7)
    const current = groups.get(key)

    if (!current) {
      groups.set(key, {
        key,
        from: total.businessDate,
        to: total.businessDate,
        salesCents: total.salesCents,
        expensesCents: total.expensesCents,
        netCents: total.netCents,
      })
      continue
    }

    current.to = total.businessDate
    current.salesCents += total.salesCents
    current.expensesCents += total.expensesCents
    current.netCents += total.netCents
  }

  return [...groups.values()]
}

function getIsoWeekStart(value: string): string {
  const date = parseIsoDate(value)
  const daysSinceMonday = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - daysSinceMonday)

  return date.toISOString().slice(0, 10)
}

function parseIsoDate(value: string): Date {
  const date = new Date(`${value}T00:00:00Z`)

  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value)
    throw new RangeError(`Fecha inválida: ${value}`)

  return date
}
