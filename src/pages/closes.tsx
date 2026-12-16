import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import { CashDaySummary } from '../components/cash-day-summary'
import { CashEntryForm } from '../components/cash-entry-form'
import { CashMovementList } from '../components/cash-movement-list'
import { DateNavigation } from '../components/date-navigation'
import { useOperationNotice } from '../components/offline-notice'
import { isOwnerRole, shopConfig } from '../config/shopConfig'
import {
  calculateDifference,
  calculateExpectedCash,
} from '../domain/daily-close'
import { prepareCloseAdjustment } from '../domain/entry-mutations'
import { formatBusinessDate } from '../lib/date-format'
import { createEntry, type EntryCreateInput } from '../lib/entries'
import { formatCents, parsePesosToCents } from '../lib/money'
import {
  closeDay,
  loadDailyClose,
  loadPeriodReport,
  type DailyClose,
  type PeriodReport,
} from '../lib/reports'

export function ClosesPage() {
  const { user } = useAuth()
  const { clearOperationFailure, reportOperationFailure } =
    useOperationNotice()
  const [businessDate, setBusinessDate] = useState(user?.today ?? '')
  const [report, setReport] = useState<PeriodReport | null>(null)
  const [dailyClose, setDailyClose] = useState<DailyClose | null>(null)
  const [openingCash, setOpeningCash] = useState('0')
  const [countedCash, setCountedCash] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isClosing, setIsClosing] = useState(false)
  const [isCreatingEntry, setIsCreatingEntry] = useState(false)
  const [isEntryPanelOpen, setIsEntryPanelOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    if (!user || !businessDate) return

    let isCurrent = true

    async function loadCloseData() {
      setIsLoading(true)
      setErrorMessage(null)
      setSuccessMessage(null)

      try {
        const [nextReport, nextClose] = await Promise.all([
          loadPeriodReport({
            shopId: user!.shopId,
            from: businessDate,
            to: businessDate,
          }),
          loadDailyClose({
            shopId: user!.shopId,
            businessDate,
          }),
        ])

        if (!isCurrent) return

        setReport(nextReport)
        setDailyClose(nextClose)
        setOpeningCash(
          nextClose ? centsToInputValue(nextClose.opening_cash_cents) : '0',
        )
        setCountedCash(
          nextClose?.counted_cash_cents === null ||
            nextClose?.counted_cash_cents === undefined
            ? nextReport.entries.length === 0
              ? '0'
              : ''
            : centsToInputValue(nextClose.counted_cash_cents),
        )
      } catch (error) {
        if (!isCurrent) return

        setReport(null)
        setDailyClose(null)
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'No pudimos cargar el cierre.',
        )
      } finally {
        if (isCurrent) setIsLoading(false)
      }
    }

    void loadCloseData()

    return () => {
      isCurrent = false
    }
  }, [businessDate, reloadCount, user])

  const preview = useMemo(() => {
    const openingCashCents = parsePesosToCents(openingCash)
    const countedCashCents = parsePesosToCents(countedCash)

    if (!report || openingCashCents === null) return null

    const expectedCashCents = calculateExpectedCash({
      openingCashCents,
      summary: report.summary,
    })

    return {
      expectedCashCents,
      differenceCents:
        countedCashCents === null
          ? null
          : calculateDifference({
              countedCashCents,
              expectedCashCents,
            }),
    }
  }, [countedCash, openingCash, report])

  if (!user || !isOwnerRole(user.role)) return null

  const { role, shopId, today } = user
  const isClosed = Boolean(dailyClose?.closed_at)
  const formattedDate = formatBusinessDate(businessDate)

  function handleBusinessDateChange(nextDate: string) {
    setIsEntryPanelOpen(false)
    setBusinessDate(nextDate)
  }

  async function handleCreateCloseEntry(
    input: EntryCreateInput,
    context: { justification: string | null },
  ): Promise<boolean> {
    setErrorMessage(null)
    setSuccessMessage(null)
    clearOperationFailure()
    setIsCreatingEntry(true)

    let latestClose: DailyClose | null

    try {
      latestClose = await loadDailyClose({ shopId, businessDate })
    } catch (error) {
      console.error('No se pudo verificar el estado del cierre.', error)
      setErrorMessage(
        'No pudimos verificar si la caja está abierta. Intentá nuevamente.',
      )
      reportOperationFailure(
        'No pudimos verificar el día. El movimiento y la justificación siguen en pantalla.',
      )
      setIsCreatingEntry(false)
      return false
    }

    if (latestClose?.closed_at) {
      setDailyClose(latestClose)
      setErrorMessage(
        'La caja está cerrada. No se pueden agregar movimientos.',
      )
      setIsCreatingEntry(false)
      return false
    }

    const prepared = prepareCloseAdjustment({
      input,
      businessDate,
      justification: context.justification ?? '',
      isClosed: false,
      hasPermission: isOwnerRole(role),
    })

    if (!prepared.value) {
      setErrorMessage(prepared.error)
      setIsCreatingEntry(false)
      return false
    }

    try {
      await createEntry({ shopId, input: prepared.value })
    } catch (error) {
      console.error('No se pudo cargar el movimiento desde Cierres.', error)
      setErrorMessage(
        'No pudimos guardar el movimiento. Revisá internet e intentá de nuevo.',
      )
      reportOperationFailure(
        'No pudimos guardar el movimiento. El monto, los campos y la justificación siguen en pantalla.',
      )
      setIsCreatingEntry(false)
      return false
    }

    try {
      const updatedReport = await loadPeriodReport({
        shopId,
        from: businessDate,
        to: businessDate,
      })

      setReport(updatedReport)
      setSuccessMessage(
        'Movimiento cargado desde Cierres. Podés agregar otro.',
      )
      clearOperationFailure()
    } catch (error) {
      console.error('El movimiento se guardó, pero no se pudo actualizar Cierres.', error)
      setErrorMessage(
        'El movimiento se guardó, pero no pudimos actualizar el resumen. Tocá Reintentar.',
      )
    }

    setIsCreatingEntry(false)
    return true
  }

  async function handleCloseDay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    const openingCashCents = parsePesosToCents(openingCash)
    const countedCashCents = parsePesosToCents(countedCash)

    if (openingCashCents === null) {
      setErrorMessage('Ingresá un fondo inicial válido, igual o mayor a cero.')
      return
    }

    if (countedCashCents === null) {
      setErrorMessage('Ingresá cuánto efectivo contaste en el cajón.')
      return
    }

    const shouldClose = window.confirm(
      `¿Cerrar la caja del ${formattedDate}? Después no se podrán cargar ni anular movimientos de ese día.`,
    )

    if (!shouldClose) return

    setIsClosing(true)

    try {
      const savedClose = await closeDay({
        shopId,
        businessDate,
        openingCashCents,
        countedCashCents,
      })
      const updatedReport = await loadPeriodReport({
        shopId,
        from: businessDate,
        to: businessDate,
      })

      setDailyClose(savedClose)
      setReport(updatedReport)
      setSuccessMessage('Caja cerrada correctamente.')
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'No pudimos cerrar la caja.',
      )
    } finally {
      setIsClosing(false)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-black tracking-tight">Cierres</h1>
        <p className="mt-1 text-stone-600">
          Revisá el día, contá el efectivo y guardá la foto del cierre.
        </p>
      </header>

      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <DateNavigation
          date={businessDate}
          label="Fecha a revisar"
          onDateChange={handleBusinessDateChange}
          period="hoy"
          today={today}
        />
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

      {successMessage ? (
        <p
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-950"
          aria-live="polite"
          role="status"
        >
          {successMessage}
        </p>
      ) : null}

      {isLoading ? (
        <CloseSkeleton />
      ) : report ? (
        <>
          <section
            aria-labelledby="close-status-title"
            className={`rounded-3xl border p-5 shadow-sm sm:p-6 ${
              isClosed
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-amber-300 bg-amber-50'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-black" id="close-status-title">
                  {isClosed ? 'Caja cerrada' : 'Caja abierta'}
                </h2>
                <p className="mt-1 text-sm leading-6 text-stone-700">
                  {isClosed
                    ? `El ${formattedDate} ya tiene un cierre guardado.`
                    : `El ${formattedDate} todavía admite movimientos.`}
                </p>
              </div>
              {!isClosed ? (
                <button
                  aria-expanded={isEntryPanelOpen}
                  className="min-h-12 shrink-0 rounded-xl bg-[var(--color-brand)] px-5 font-black text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
                  onClick={() =>
                    setIsEntryPanelOpen((isCurrentOpen) => !isCurrentOpen)
                  }
                  type="button"
                >
                  {isEntryPanelOpen ? 'Ocultar carga' : 'Agregar movimiento'}
                </button>
              ) : null}
            </div>
          </section>

          {!isClosed && isEntryPanelOpen ? (
            <CashEntryForm
              businessDate={businessDate}
              description={shopConfig.copy.closeAdjustmentDescription}
              isClosed={false}
              isSubmitting={isCreatingEntry}
              key={businessDate}
              onSubmit={handleCreateCloseEntry}
              requiresJustification
              title={shopConfig.copy.closeAdjustmentTitle}
            />
          ) : null}

          <div className="grid items-start gap-6 md:grid-cols-[minmax(19rem,0.8fr)_minmax(0,1.1fr)] lg:grid-cols-[minmax(19rem,0.8fr)_minmax(0,1.35fr)]">
            <ClosePanel
              countedCash={countedCash}
              dailyClose={dailyClose}
              isClosed={isClosed}
              isClosing={isClosing}
              onCountedCashChange={setCountedCash}
              onOpeningCashChange={setOpeningCash}
              onSubmit={handleCloseDay}
              openingCash={openingCash}
              preview={preview}
              report={report}
            />
            <CashDaySummary
              summary={report.summary}
              title={`Resumen — ${formattedDate}`}
            />
          </div>

          <CashMovementList
            description={shopConfig.copy.voidedExcludedFromSummary}
            emptyDescription="El día no tiene movimientos. Igual podés cerrarlo en cero."
            entries={report.entries}
            title="Movimientos del día"
          />
        </>
      ) : null}
    </div>
  )
}

interface ClosePanelProps {
  countedCash: string
  dailyClose: DailyClose | null
  isClosed: boolean
  isClosing: boolean
  openingCash: string
  preview: ClosePreview | null
  report: PeriodReport
  onCountedCashChange: (value: string) => void
  onOpeningCashChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
}

function ClosePanel({
  countedCash,
  dailyClose,
  isClosed,
  isClosing,
  openingCash,
  preview,
  report,
  onCountedCashChange,
  onOpeningCashChange,
  onSubmit,
}: ClosePanelProps) {
  const cashAmounts =
    report.summary.byPaymentMethod[shopConfig.cashPaymentMethod]

  return (
    <section
      aria-labelledby="cash-count-title"
      className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 className="text-xl font-bold" id="cash-count-title">
        Arqueo de efectivo
      </h2>

      <div className="mt-5 space-y-3 text-sm">
        <CloseRow label="Ventas en efectivo" value={cashAmounts.salesCents} />
        <CloseRow label="Egresos en efectivo" value={cashAmounts.expensesCents} />
      </div>

      <form className="mt-6 space-y-5" onSubmit={onSubmit}>
        <MoneyInput
          disabled={isClosed || isClosing}
          label="Fondo inicial"
          onChange={onOpeningCashChange}
          value={openingCash}
        />
        <MoneyInput
          disabled={isClosed || isClosing}
          label="Efectivo contado"
          onChange={onCountedCashChange}
          value={countedCash}
        />

        {isClosed && dailyClose ? (
          <div className="rounded-2xl bg-stone-100 p-4">
            <CloseRow
              isEmphasized
              label="Efectivo esperado al cerrar"
              value={dailyClose.expected_cash_cents ?? 0}
            />
            <div className="mt-3">
              <CloseRow
                isEmphasized
                label="Diferencia"
                value={dailyClose.difference_cents ?? 0}
              />
            </div>
          </div>
        ) : preview ? (
          <div className="rounded-2xl bg-stone-100 p-4">
            <CloseRow
              isEmphasized
              label="Efectivo esperado"
              value={preview.expectedCashCents}
            />
            {preview.differenceCents === null ? (
              <p className="mt-3 text-xs font-medium text-stone-500">
                Ingresá el efectivo contado para calcular la diferencia.
              </p>
            ) : (
              <div className="mt-3">
                <CloseRow
                  isEmphasized
                  label="Diferencia"
                  value={preview.differenceCents}
                />
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-stone-500">
            Ingresá un fondo inicial válido para calcular el esperado.
          </p>
        )}

        <button
          className="min-h-14 w-full rounded-2xl bg-[var(--color-brand)] px-5 font-black text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isClosed || isClosing}
          type="submit"
        >
          {isClosed ? 'Caja cerrada' : isClosing ? 'Cerrando…' : 'Cerrar caja'}
        </button>
      </form>
    </section>
  )
}

interface ClosePreview {
  expectedCashCents: number
  differenceCents: number | null
}

interface MoneyInputProps {
  disabled: boolean
  label: string
  value: string
  onChange: (value: string) => void
}

function MoneyInput({
  disabled,
  label,
  value,
  onChange,
}: MoneyInputProps) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-stone-800">{label}</span>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center font-bold text-stone-500">
          $
        </span>
        <input
          autoComplete="off"
          className={`${inputClasses} pl-9 text-lg font-bold tabular-nums`}
          disabled={disabled}
          inputMode="decimal"
          maxLength={12}
          onChange={(event) => onChange(event.target.value)}
          placeholder="0"
          value={value}
        />
      </div>
    </label>
  )
}

interface CloseRowProps {
  label: string
  value: number
  isEmphasized?: boolean
}

function CloseRow({ label, value, isEmphasized = false }: CloseRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-stone-600">{label}</span>
      <span className={`tabular-nums ${isEmphasized ? 'font-black' : 'font-bold'}`}>
        {formatCents(value)}
      </span>
    </div>
  )
}

function CloseSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando cierre" className="space-y-4">
      <div className="h-24 animate-pulse rounded-3xl bg-stone-200" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-3xl bg-stone-200" />
        <div className="h-80 animate-pulse rounded-3xl bg-stone-200" />
      </div>
    </div>
  )
}

function centsToInputValue(cents: number): string {
  const pesos = Math.floor(cents / 100)
  const remainder = cents % 100

  if (remainder === 0) return pesos.toString()

  return `${pesos},${remainder.toString().padStart(2, '0')}`
}

const inputClasses =
  'mt-2 min-h-12 w-full rounded-2xl border border-stone-300 bg-white px-4 py-2 text-stone-950 outline-none transition placeholder:text-stone-400 focus:border-[var(--color-brand)] focus:ring-3 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-stone-100'
