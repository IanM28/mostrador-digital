import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { CashDaySummary } from '../components/cash-day-summary'
import { CashMovementList } from '../components/cash-movement-list'
import { shopConfig } from '../config/shopConfig'
import {
  getAnchoredPeriodRange,
  type HistoryPeriod,
} from '../lib/periods'
import {
  loadPeriodReport,
  type PeriodReport,
} from '../lib/reports'

export function HistoryPage() {
  const { user } = useAuth()
  const [period, setPeriod] = useState<HistoryPeriod>('hoy')
  const [anchorDate, setAnchorDate] = useState(user?.today ?? '')
  const [report, setReport] = useState<PeriodReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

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
        const nextReport = await loadPeriodReport({
          shopId: user!.shopId,
          from: range!.from,
          to: range!.to,
        })

        if (isCurrent) setReport(nextReport)
      } catch (error) {
        if (!isCurrent) return

        setReport(null)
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
  }, [range, user])

  if (!user || !range) return null

  const periodLabel = formatPeriodLabel(range.from, range.to)

  return (
    <div className="space-y-6">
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
                onChange={() => setPeriod(option.value)}
                type="radio"
                value={option.value}
              />
              <span className="flex min-h-12 items-center justify-center rounded-2xl border border-stone-300 px-3 text-sm font-bold text-stone-700 transition group-hover:border-stone-400 peer-checked:border-[var(--color-brand)] peer-checked:bg-rose-50 peer-checked:text-[var(--color-brand-strong)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-brand)]">
                {option.label}
              </span>
            </label>
          ))}
        </div>

        <label className="mt-5 block max-w-xs">
          <span className="text-sm font-bold text-stone-800">
            Fecha de referencia
          </span>
          <input
            className={dateInputClasses}
            max={user.today}
            onChange={(event) => setAnchorDate(event.target.value)}
            type="date"
            value={anchorDate}
          />
        </label>

        <p className="mt-4 text-sm font-semibold text-stone-600">
          Mostrando: {periodLabel}
        </p>
      </section>

      {errorMessage ? (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-800"
          role="alert"
        >
          {errorMessage}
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
          <CashMovementList
            description="Más recientes primero. Los anulados permanecen visibles y no integran el resumen."
            emptyDescription="No hay movimientos registrados en el período seleccionado."
            entries={report.entries}
            showDate={range.from !== range.to}
            title="Detalle del período"
          />
        </>
      ) : null}
    </div>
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

function formatPeriodLabel(from: string, to: string): string {
  if (from === to) return formatDate(from)

  return `${formatDate(from)} al ${formatDate(to)}`
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

const dateInputClasses =
  'mt-2 min-h-12 w-full rounded-2xl border border-stone-300 bg-white px-4 py-2 font-semibold text-stone-950 outline-none transition focus:border-[var(--color-brand)] focus:ring-3 focus:ring-rose-100'
