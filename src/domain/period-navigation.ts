export type HistoryPeriod = 'hoy' | 'semana' | 'mes' | 'anio'
export type ShiftDirection = -1 | 1

interface ShiftPeriodDateInput {
  date: string
  period: HistoryPeriod
  direction: ShiftDirection
  maximumDate: string
}

export interface DailyTotal {
  businessDate: string
  salesCents: number
  expensesCents: number
  netCents: number
}

interface FillDailyTotalsInput {
  from: string
  to: string
  totals: Omit<DailyTotal, 'netCents'>[]
}

export interface MonthCalendarDay {
  date: string
  dayNumber: number
  isFuture: boolean
}

interface BuildMonthCalendarInput {
  monthDate: string
  maximumDate: string
}

export function shiftPeriodDate({
  date,
  period,
  direction,
  maximumDate,
}: ShiftPeriodDateInput): string {
  const sourceDate = parseIsoDate(date)
  parseIsoDate(maximumDate)

  const shiftedDate =
    period === 'hoy'
      ? addUtcDays(sourceDate, direction)
      : period === 'semana'
        ? addUtcDays(sourceDate, direction * 7)
        : period === 'mes'
          ? addUtcMonthsClamped(sourceDate, direction)
          : addUtcMonthsClamped(sourceDate, direction * 12)

  const shiftedIsoDate = formatIsoDate(shiftedDate)

  return shiftedIsoDate > maximumDate ? maximumDate : shiftedIsoDate
}

export function fillDailyTotals({
  from,
  to,
  totals,
}: FillDailyTotalsInput): DailyTotal[] {
  const totalsByDate = new Map(
    totals.map((total) => [total.businessDate, total]),
  )

  return enumerateIsoDates(from, to).map((businessDate) => {
    const total = totalsByDate.get(businessDate)
    const salesCents = total?.salesCents ?? 0
    const expensesCents = total?.expensesCents ?? 0

    return {
      businessDate,
      salesCents,
      expensesCents,
      netCents: salesCents - expensesCents,
    }
  })
}

export function buildMonthCalendar({
  monthDate,
  maximumDate,
}: BuildMonthCalendarInput): Array<MonthCalendarDay | null> {
  const sourceDate = parseIsoDate(monthDate)
  parseIsoDate(maximumDate)

  const year = sourceDate.getUTCFullYear()
  const month = sourceDate.getUTCMonth()
  const firstDay = new Date(Date.UTC(year, month, 1))
  const lastDay = new Date(Date.UTC(year, month + 1, 0))
  const leadingEmptyDays = (firstDay.getUTCDay() + 6) % 7
  const days: Array<MonthCalendarDay | null> = Array.from(
    { length: leadingEmptyDays },
    () => null,
  )

  for (let day = 1; day <= lastDay.getUTCDate(); day += 1) {
    const date = formatIsoDate(new Date(Date.UTC(year, month, day)))

    days.push({
      date,
      dayNumber: day,
      isFuture: date > maximumDate,
    })
  }

  while (days.length % 7 !== 0) days.push(null)

  return days
}

function enumerateIsoDates(from: string, to: string): string[] {
  const fromDate = parseIsoDate(from)
  const toDate = parseIsoDate(to)

  if (from > to)
    throw new RangeError('La fecha desde no puede ser posterior a la fecha hasta.')

  const dates: string[] = []

  for (
    let currentDate = fromDate;
    currentDate <= toDate;
    currentDate = addUtcDays(currentDate, 1)
  )
    dates.push(formatIsoDate(currentDate))

  return dates
}

function addUtcDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setUTCDate(result.getUTCDate() + days)
  return result
}

function addUtcMonthsClamped(date: Date, months: number): Date {
  const targetMonthStart = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1),
  )
  const targetMonthEnd = new Date(
    Date.UTC(
      targetMonthStart.getUTCFullYear(),
      targetMonthStart.getUTCMonth() + 1,
      0,
    ),
  )
  const day = Math.min(date.getUTCDate(), targetMonthEnd.getUTCDate())

  return new Date(
    Date.UTC(
      targetMonthStart.getUTCFullYear(),
      targetMonthStart.getUTCMonth(),
      day,
    ),
  )
}

function parseIsoDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new RangeError(`Fecha inválida: ${value}`)

  const [, year, month, day] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))

  if (formatIsoDate(date) !== value) throw new RangeError(`Fecha inválida: ${value}`)

  return date
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}
