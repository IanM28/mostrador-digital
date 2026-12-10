import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { CashDaySummary } from '../components/cash-day-summary'
import { CashMovementList } from '../components/cash-movement-list'
import { DateNavigation } from '../components/date-navigation'
import { HistoryPrintReport } from '../components/history-print-report'
import { shopConfig } from '../config/shopConfig'
import { prepareHistoryPrintReport } from '../domain/history-print-report'
import {
  buildMonthCalendar,
  fillDailyTotals,
  type DailyTotal,
  type MonthCalendarDay,
} from '../domain/period-navigation'
import { formatCents } from '../lib/money'
import {
  getAnchoredPeriodRange,
  type HistoryPeriod,
} from '../lib/periods'
import {
  formatBusinessDate,
  formatBusinessDateRange,
} from '../lib/date-format'
import { buildPeriodCsv, downloadCsv } from '../lib/csv'
import {
  loadDailyClose,
  loadPeriodReport,
  type DailyClose,
  type PeriodReport,
} from '../lib/reports'

export function HistoryPage() {
  const { user } = useAuth()
  const [period, setPeriod] = useState<HistoryPeriod>('hoy')
  const [anchorDate, setAnchorDate] = useState(user?.today ?? '')
  const [report, setReport] = useState<PeriodReport | null>(null)
  const [dailyClose, setDailyClose] = useState<DailyClose | null>(null)
  const [printIssuedAt, setPrintIssuedAt] = useState(
    () => new Date().toISOString(),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(
    null,
  )
  const [selectedDayReport, setSelectedDayReport] =
    useState<PeriodReport | null>(null)
  const [isSelectedDayLoading, setIsSelectedDayLoading] = useState(false)
  const [selectedDayError, setSelectedDayError] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)
  const [selectedDayReloadCount, setSelectedDayReloadCount] = useState(0)

  const range = useMemo(() => {
    if (!user || !anchorDate) return null

    return getAnchoredPeriodRange({
      period,
      anchorDate,
      maximumDate: user.today,
    })
  }, [anchorDate, period, user])

  useEffect(() => {
    if (!user || !range) return

    let isCurrent = true

    async function loadHistory() {
      setIsLoading(true)
      setErrorMessage(null)

      try {
        const [nextReport, nextDailyClose] = await Promise.all([
          loadPeriodReport({
            shopId: user!.shopId,
            from: range!.from,
            to: range!.to,
          }),
          period === 'hoy'
            ? loadDailyClose({
                shopId: user!.shopId,
                businessDate: range!.from,
              })
            : Promise.resolve(null),
        ])

        if (isCurrent) {
          setReport(nextReport)
          setDailyClose(nextDailyClose)
        }
      } catch (error) {
        if (!isCurrent) return

        setReport(null)
        setDailyClose(null)
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'No pudimos cargar el historial.',
        )
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    void loadHistory()

    return () => {
      isCurrent = false
    }
  }, [period, range, reloadCount, user])

  useEffect(() => {
    if (!user || !selectedCalendarDate) {
      setSelectedDayReport(null)
      setSelectedDayError(null)
      return
    }

    let isCurrent = true

    async function loadSelectedDay() {
      setIsSelectedDayLoading(true)
      setSelectedDayError(null)

      try {
        const nextReport = await loadPeriodReport({
          shopId: user!.shopId,
          from: selectedCalendarDate!,
          to: selectedCalendarDate!,
        })

        if (isCurrent) setSelectedDayReport(nextReport)
      } catch (error) {
        if (!isCurrent) return

        setSelectedDayReport(null)
        setSelectedDayError(
          error instanceof Error
            ? error.message
            : 'No pudimos cargar el detalle del día.',
        )
      } finally {
        if (isCurrent) setIsSelectedDayLoading(false)
      }
    }

    void loadSelectedDay()

    return () => {
      isCurrent = false
    }
  }, [selectedCalendarDate, selectedDayReloadCount, user])

  if (!user || !range) return null

  const periodLabel = formatBusinessDateRange(range.from, range.to)
  const exportFilename = `caja-${range.from}-${range.to}.csv`
  const dailyTotals = report
    ? fillDailyTotals({
        from: range.from,
        to: range.to,
        totals: report.dailyTotals,
      })
    : []
  const monthCalendar =
    period === 'mes'
      ? buildMonthCalendar({
          monthDate: anchorDate,
          maximumDate: user.today,
        })
      : []
  const printReport = report
    ? prepareHistoryPrintReport({
        period,
        from: range.from,
        to: range.to,
        issuedAt: printIssuedAt,
        summary: report.summary,
        dailyTotals: report.dailyTotals,
        entries: report.entries,
        totalEntries: report.totalEntries,
        dailyClose: dailyClose
          ? {
              closedAt: dailyClose.closed_at,
              openingCashCents: dailyClose.opening_cash_cents,
              countedCashCents: dailyClose.counted_cash_cents,
              expectedCashCents: dailyClose.expected_cash_cents,
              differenceCents: dailyClose.difference_cents,
            }
          : null,
      })
    : null

  function handlePeriodChange(nextPeriod: HistoryPeriod) {
    setPeriod(nextPeriod)
    setSelectedCalendarDate(null)
  }

  function handleGoToDay(date: string) {
    setPeriod('hoy')
    setAnchorDate(date)
    setSelectedCalendarDate(null)
  }

  function handleExportCsv() {
    if (!report) return

    downloadCsv({
      contents: buildPeriodCsv({
        dailyTotals: report.dailyTotals,
        summary: report.summary,
      }),
      filename: exportFilename,
    })
  }

  function handlePrintReport() {
    if (!report) return

    setPrintIssuedAt(new Date().toISOString())
    requestAnimationFrame(() => window.print())
  }

  return (
    <>
      <div className="screen-only space-y-6">
      <header>
        <h1 className="text-3xl font-black tracking-tight">Historial</h1>
        <p className="mt-1 text-stone-600">
          Consultá movimientos y resultados por período.
        </p>
      </header>

      <section
        aria-labelledby="history-filters-title"
        className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h2 className="text-lg font-bold" id="history-filters-title">
          Período
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {shopConfig.historyPeriods.map((option) => (
            <label className="group cursor-pointer" key={option.value}>
              <input
                checked={period === option.value}
                className="peer sr-only"
                name="history-period"
                onChange={() => handlePeriodChange(option.value)}
                type="radio"
                value={option.value}
              />
              <span className="flex min-h-12 items-center justify-center rounded-2xl border border-stone-300 px-3 text-sm font-bold text-stone-700 transition group-hover:border-stone-400 peer-checked:border-[var(--color-brand)] peer-checked:bg-rose-50 peer-checked:text-[var(--color-brand-strong)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-brand)]">
                {option.label}
              </span>
            </label>
          ))}
        </div>

        <div className="mt-5">
          <DateNavigation
            date={anchorDate}
            label="Fecha de referencia"
            onDateChange={(date) => {
              setAnchorDate(date)
              setSelectedCalendarDate(null)
            }}
            period={period}
            today={user.today}
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-stone-600">
            Mostrando: {periodLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="min-h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-700 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading || !report}
              onClick={handleExportCsv}
              type="button"
            >
              Descargar CSV
            </button>
            <button
              className="min-h-11 rounded-xl bg-stone-900 px-4 text-sm font-bold text-white transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading || !report}
              onClick={handlePrintReport}
              type="button"
            >
              {shopConfig.copy.historyReport.buttonLabel}
            </button>
          </div>
        </div>
      </section>

      {errorMessage ? (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-800 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{errorMessage}</span>
          <button
            className="min-h-11 self-start rounded-xl border border-red-300 bg-white px-4 font-bold text-red-800 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:self-auto"
            disabled={isLoading}
            onClick={() => setReloadCount((current) => current + 1)}
            type="button"
          >
            Reintentar
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <HistorySkeleton />
      ) : report ? (
        <>
          {report.totalEntries > report.entries.length ? (
            <p className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-950">
              El resumen incluye todos los movimientos. El detalle muestra los
              {` ${report.entries.length}`} más recientes de {report.totalEntries}.
            </p>
          ) : null}

          <CashDaySummary
            summary={report.summary}
            title={`Resumen — ${periodLabel}`}
          />

          {period === 'semana' ? (
            <WeeklyBreakdown
              onSelectDay={handleGoToDay}
              totals={dailyTotals}
            />
          ) : null}

          {period === 'mes' ? (
            <>
              <MonthCalendar
                calendar={monthCalendar}
                monthDate={anchorDate}
                onSelectDay={setSelectedCalendarDate}
                selectedDate={selectedCalendarDate}
                totals={dailyTotals}
              />
              {selectedCalendarDate ? (
                <SelectedDayPanel
                  date={selectedCalendarDate}
                  errorMessage={selectedDayError}
                  isLoading={isSelectedDayLoading}
                  onGoToDay={handleGoToDay}
                  onRetry={() =>
                    setSelectedDayReloadCount((current) => current + 1)
                  }
                  report={selectedDayReport}
                />
              ) : null}
            </>
          ) : null}

          <CashMovementList
            description={`Más recientes primero. ${shopConfig.copy.voidedExcludedFromSummary}`}
            emptyDescription="No hay movimientos registrados en el período seleccionado."
            entries={report.entries}
            showDate={range.from !== range.to}
            title="Detalle del período"
          />
        </>
      ) : null}
      </div>
      {printReport ? <HistoryPrintReport report={printReport} /> : null}
    </>
  )
}

interface WeeklyBreakdownProps {
  totals: DailyTotal[]
  onSelectDay: (date: string) => void
}

function WeeklyBreakdown({
  totals,
  onSelectDay,
}: WeeklyBreakdownProps) {
  return (
    <section aria-labelledby="weekly-breakdown-title">
      <div>
        <h2 className="text-xl font-bold tracking-tight" id="weekly-breakdown-title">
          Semana día por día
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Elegí un día para abrir su detalle completo.
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {totals.map((total) => (
          <button
            aria-label={`Abrir ${formatBusinessDate(total.businessDate, {
              dateStyle: 'full',
            })}, ventas ${formatCents(total.salesCents)}, egresos ${formatCents(total.expensesCents)}`}
            className="rounded-3xl border border-stone-200 bg-white p-4 text-left shadow-sm transition hover:border-[var(--color-brand)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
            key={total.businessDate}
            onClick={() => onSelectDay(total.businessDate)}
            type="button"
          >
            <p className="font-black capitalize">
              {formatBusinessDate(total.businessDate, { weekday: 'long' })}
            </p>
            <p className="mt-0.5 text-xs text-stone-500">
              {formatBusinessDate(total.businessDate, {
                day: '2-digit',
                month: '2-digit',
              })}
            </p>
            <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2">
              <p className="text-xs font-semibold text-emerald-800">Ventas</p>
              <p className="font-black tabular-nums text-emerald-950">
                {formatCents(total.salesCents)}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span className="text-stone-500">Egresos</span>
              <span className="font-bold tabular-nums">
                {formatCents(total.expensesCents)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-stone-200 pt-2 text-sm">
              <span className="font-bold">Balance</span>
              <span className="font-black tabular-nums">
                {formatCents(total.netCents)}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}

interface MonthCalendarProps {
  calendar: Array<MonthCalendarDay | null>
  monthDate: string
  selectedDate: string | null
  totals: DailyTotal[]
  onSelectDay: (date: string) => void
}

function MonthCalendar({
  calendar,
  monthDate,
  selectedDate,
  totals,
  onSelectDay,
}: MonthCalendarProps) {
  const totalsByDate = new Map(
    totals.map((total) => [total.businessDate, total]),
  )

  return (
    <section
      aria-labelledby="month-calendar-title"
      className="rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div>
        <h2 className="text-xl font-bold capitalize" id="month-calendar-title">
          {formatBusinessDate(monthDate, {
            month: 'long',
            year: 'numeric',
          })}
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          Seleccioná un día para desplegar su resumen.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1 sm:gap-2">
        {shopConfig.calendarWeekdayLabels.map((label) => (
          <div
            className="pb-1 text-center text-[0.68rem] font-black uppercase tracking-wide text-stone-500 sm:text-xs"
            key={label}
          >
            {label}
          </div>
        ))}

        {calendar.map((day, index) => {
          if (!day)
            return (
              <div aria-hidden="true" key={`empty-${index}`} />
            )

          const total = totalsByDate.get(day.date)
          const hasActivity = Boolean(
            total && (total.salesCents > 0 || total.expensesCents > 0),
          )
          const netCents = total?.netCents ?? 0
          const isSelected = selectedDate === day.date

          return (
            <button
              aria-label={`${formatBusinessDate(day.date)}: ${
                hasActivity ? `balance ${formatCents(netCents)}` : 'sin movimientos'
              }`}
              className={[
                'flex min-h-16 flex-col rounded-xl border p-1.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--color-brand)] sm:min-h-20 sm:p-2',
                day.isFuture
                  ? 'cursor-not-allowed border-transparent bg-stone-50 text-stone-300'
                  : hasActivity && netCents >= 0
                    ? 'border-emerald-200 bg-emerald-50 hover:border-emerald-500'
                    : hasActivity
                      ? 'border-rose-200 bg-rose-50 hover:border-rose-400'
                      : 'border-stone-200 bg-white hover:border-stone-400',
                isSelected ? 'ring-2 ring-[var(--color-brand)]' : '',
              ].join(' ')}
              disabled={day.isFuture}
              key={day.date}
              onClick={() => onSelectDay(day.date)}
              type="button"
            >
              <span className="text-xs font-black sm:text-sm">
                {day.dayNumber}
              </span>
              <span className="mt-auto hidden text-[0.68rem] font-bold tabular-nums sm:block">
                {hasActivity ? formatCents(netCents) : 'Sin mov.'}
              </span>
              <span
                aria-hidden="true"
                className={`mt-auto size-1.5 rounded-full sm:hidden ${
                  hasActivity ? 'bg-current' : 'bg-stone-200'
                }`}
              />
            </button>
          )
        })}
      </div>
    </section>
  )
}

interface SelectedDayPanelProps {
  date: string
  errorMessage: string | null
  isLoading: boolean
  report: PeriodReport | null
  onGoToDay: (date: string) => void
  onRetry: () => void
}

function SelectedDayPanel({
  date,
  errorMessage,
  isLoading,
  report,
  onGoToDay,
  onRetry,
}: SelectedDayPanelProps) {
  return (
    <section
      aria-labelledby="selected-day-title"
      className="rounded-3xl border border-[var(--color-brand)] bg-rose-50/40 p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black" id="selected-day-title">
            Detalle del {formatBusinessDate(date)}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Resumen y movimientos del día seleccionado.
          </p>
        </div>
        <button
          className="min-h-11 self-start rounded-xl bg-[var(--color-brand)] px-4 text-sm font-bold text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
          onClick={() => onGoToDay(date)}
          type="button"
        >
          Ir a ese día
        </button>
      </div>

      {errorMessage ? (
        <div
          className="mt-5 flex flex-col gap-3 text-sm font-semibold text-red-800 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{errorMessage}</span>
          <button
            className="min-h-11 self-start rounded-xl border border-red-300 bg-white px-4 font-bold transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:self-auto"
            onClick={onRetry}
            type="button"
          >
            Reintentar
          </button>
        </div>
      ) : isLoading ? (
        <div
          aria-busy="true"
          aria-label="Cargando detalle del día"
          className="mt-5 h-40 animate-pulse rounded-2xl bg-stone-200"
        />
      ) : report ? (
        <div className="mt-6 space-y-6">
          <CashDaySummary
            summary={report.summary}
            title={`Resumen — ${formatBusinessDate(date)}`}
          />
          <CashMovementList
            description={shopConfig.copy.voidedExcludedFromSummary}
            emptyDescription="No hay movimientos registrados en este día."
            entries={report.entries}
            title="Movimientos del día seleccionado"
          />
        </div>
      ) : null}
    </section>
  )
}

function HistorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando historial" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
        <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
        <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
      </div>
      <div className="h-56 animate-pulse rounded-3xl bg-stone-200" />
    </div>
  )
}
