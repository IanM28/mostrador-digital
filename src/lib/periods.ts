import type { HistoryPeriod } from '../domain/period-navigation'

export interface DateRange {
  from: string
  to: string
}

export interface GetPeriodRangeInput {
  period: Period
  today: string
  range?: DateRange
}

export type Period = 'hoy' | 'ayer' | 'semana' | 'mes' | 'anio' | 'rango'
export type { HistoryPeriod }

interface GetAnchoredPeriodRangeInput {
  period: HistoryPeriod
  anchorDate: string
  maximumDate: string
}

export function getPeriodRange({
  period,
  today,
  range,
}: GetPeriodRangeInput): DateRange {
  const todayDate = parseIsoDate(today)

  if (period === 'rango') return validateRange(range)
  if (period === 'hoy') return { from: today, to: today }

  if (period === 'ayer') {
    const yesterday = formatIsoDate(addUtcDays(todayDate, -1))
    return { from: yesterday, to: yesterday }
  }

  if (period === 'semana') {
    const daysSinceMonday = (todayDate.getUTCDay() + 6) % 7
    return {
      from: formatIsoDate(addUtcDays(todayDate, -daysSinceMonday)),
      to: today,
    }
  }

  if (period === 'mes') return { from: `${today.slice(0, 7)}-01`, to: today }

  return { from: `${today.slice(0, 4)}-01-01`, to: today }
}

export function getAnchoredPeriodRange({
  period,
  anchorDate,
  maximumDate,
}: GetAnchoredPeriodRangeInput): DateRange {
  const anchor = parseIsoDate(anchorDate)
  parseIsoDate(maximumDate)

  if (anchorDate > maximumDate)
    throw new RangeError('La fecha elegida no puede ser posterior a hoy.')

  if (period === 'hoy') return { from: anchorDate, to: anchorDate }

  if (period === 'semana') {
    const daysSinceMonday = (anchor.getUTCDay() + 6) % 7
    const monday = addUtcDays(anchor, -daysSinceMonday)
    const sunday = addUtcDays(monday, 6)

    return {
      from: formatIsoDate(monday),
      to: minIsoDate(formatIsoDate(sunday), maximumDate),
    }
  }

  if (period === 'mes') {
    const year = anchor.getUTCFullYear()
    const month = anchor.getUTCMonth()
    const monthEnd = new Date(Date.UTC(year, month + 1, 0))

    return {
      from: `${anchorDate.slice(0, 7)}-01`,
      to: minIsoDate(formatIsoDate(monthEnd), maximumDate),
    }
  }

  return {
    from: `${anchorDate.slice(0, 4)}-01-01`,
    to: minIsoDate(`${anchorDate.slice(0, 4)}-12-31`, maximumDate),
  }
}

function validateRange(range: DateRange | undefined): DateRange {
  if (!range) throw new RangeError('El rango requiere fechas desde y hasta.')

  parseIsoDate(range.from)
  parseIsoDate(range.to)

  if (range.from > range.to)
    throw new RangeError('La fecha desde no puede ser posterior a la fecha hasta.')

  return range
}

function parseIsoDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new RangeError(`Fecha inválida: ${value}`)

  const [, year, month, day] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))

  if (formatIsoDate(date) !== value) throw new RangeError(`Fecha inválida: ${value}`)

  return date
}

function addUtcDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setUTCDate(result.getUTCDate() + days)
  return result
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function minIsoDate(firstDate: string, secondDate: string): string {
  return firstDate < secondDate ? firstDate : secondDate
}
