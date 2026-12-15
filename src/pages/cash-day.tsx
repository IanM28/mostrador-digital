import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { CashDaySummary } from '../components/cash-day-summary'
import { CashEntryForm } from '../components/cash-entry-form'
import { CashMovementList } from '../components/cash-movement-list'
import { EntryEditor } from '../components/entry-editor'
import { useOperationNotice } from '../components/offline-notice'
import {
  calculateCashDaySummary,
  type CashEntry,
} from '../domain/cash-day-summary'
import type { PreparedEntryUpdate } from '../domain/entry-mutations'
import { formatBusinessDate } from '../lib/date-format'
import {
  createEntry,
  updateEntry,
  voidEntry,
  type EntryCreateInput,
} from '../lib/entries'
import { supabase } from '../lib/supabase'

export function CashDayPage() {
  const { user } = useAuth()
  const { clearOperationFailure, reportOperationFailure } =
    useOperationNotice()
  const [entries, setEntries] = useState<CashEntry[]>([])
  const [closedAt, setClosedAt] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingEntry, setEditingEntry] = useState<CashEntry | null>(null)
  const [isEditingEntry, setIsEditingEntry] = useState(false)
  const [voidingEntryId, setVoidingEntryId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return

    let isCurrent = true

    async function loadInitialData() {
      setIsLoading(true)
      const result = await fetchCashDay(user!.shopId, user!.today)

      if (!isCurrent) return

      if (result.error) {
        console.error('No se pudo cargar la caja del día.', result.error)
        setErrorMessage(
          'No pudimos cargar la caja. Revisá internet e intentá de nuevo.',
        )
      } else {
        setEntries(result.entries)
        setClosedAt(result.closedAt)
      }

      setIsLoading(false)
    }

    void loadInitialData()

    return () => {
      isCurrent = false
    }
  }, [user])

  const summary = useMemo(() => calculateCashDaySummary(entries), [entries])

  if (!user) return null

  const { id: userId, shopId, today } = user
  const formattedDate = formatBusinessDate(today, {
    dateStyle: 'full',
  })

  async function handleRefresh() {
    setErrorMessage(null)
    setSuccessMessage(null)
    setIsRefreshing(true)

    const result = await fetchCashDay(shopId, today)

    if (result.error) {
      console.error('No se pudo actualizar la caja del día.', result.error)
      setErrorMessage(
        'No pudimos actualizar la caja. Revisá internet e intentá de nuevo.',
      )
    } else {
      setEntries(result.entries)
      setClosedAt(result.closedAt)
    }

    setIsRefreshing(false)
  }

  async function handleCreateEntry(input: EntryCreateInput): Promise<boolean> {
    setErrorMessage(null)
    setSuccessMessage(null)
    clearOperationFailure()
    setIsSubmitting(true)

    const closeResult = await fetchClosedAt(shopId, today)

    if (closeResult.error) {
      console.error('No se pudo verificar el estado de la caja.', closeResult.error)
      setErrorMessage(
        'No pudimos verificar si la caja está abierta. Intentá nuevamente.',
      )
      reportOperationFailure(
        'No pudimos verificar si la caja está abierta. Tus datos siguen en pantalla.',
      )
      setIsSubmitting(false)
      return false
    }

    if (closeResult.closedAt) {
      setClosedAt(closeResult.closedAt)
      setErrorMessage('Caja cerrada. No se pueden registrar más movimientos.')
      setIsSubmitting(false)
      return false
    }

    try {
      await createEntry({ shopId, input })
    } catch (error) {
      console.error('No se pudo registrar el movimiento.', error)
      setErrorMessage(
        'No se guardó el movimiento. Revisá internet e intentá de nuevo.',
      )
      reportOperationFailure(
        'No se guardó el movimiento. El monto y los datos ingresados siguen en pantalla.',
      )
      setIsSubmitting(false)
      return false
    }

    const result = await fetchCashDay(shopId, today)

    if (result.error) {
      console.error('El movimiento se guardó, pero no se pudo actualizar la lista.', result.error)
      setErrorMessage(
        'El movimiento se guardó, pero no pudimos actualizar la lista. Tocá Actualizar.',
      )
    } else {
      setEntries(result.entries)
      setClosedAt(result.closedAt)
      setSuccessMessage('Movimiento guardado correctamente.')
      clearOperationFailure()
    }

    setIsSubmitting(false)
    return true
  }

  async function handleVoidEntry(
    entryId: string,
    reason: string | null,
  ): Promise<boolean> {
    setErrorMessage(null)
    setSuccessMessage(null)
    clearOperationFailure()
    setVoidingEntryId(entryId)

    const closeResult = await fetchClosedAt(shopId, today)

    if (closeResult.error) {
      console.error('No se pudo verificar el estado de la caja.', closeResult.error)
      setErrorMessage(
        'No pudimos verificar si la caja está abierta. Intentá nuevamente.',
      )
      reportOperationFailure(
        'No pudimos verificar si la caja está abierta. El motivo sigue en pantalla.',
      )
      setVoidingEntryId(null)
      return false
    }

    if (closeResult.closedAt) {
      setClosedAt(closeResult.closedAt)
      setErrorMessage('Caja cerrada. No se pueden anular movimientos.')
      setVoidingEntryId(null)
      return false
    }

    try {
      await voidEntry({ entryId, shopId, userId, reason })
    } catch (error) {
      console.error('No se pudo anular el movimiento.', error)
      setErrorMessage(
        'No pudimos anular el movimiento. Revisá internet e intentá de nuevo.',
      )
      reportOperationFailure(
        'No pudimos anular el movimiento. El motivo sigue en pantalla.',
      )
      setVoidingEntryId(null)
      return false
    }

    const result = await fetchCashDay(shopId, today)

    if (result.error) {
      console.error('El movimiento se anuló, pero no se pudo actualizar la lista.', result.error)
      setErrorMessage(
        'El movimiento se anuló, pero no pudimos actualizar la lista. Tocá Actualizar.',
      )
    } else {
      setEntries(result.entries)
      setClosedAt(result.closedAt)
      setSuccessMessage('Movimiento anulado correctamente.')
      clearOperationFailure()
    }

    setVoidingEntryId(null)
    return true
  }

  async function handleUpdateEntry(
    input: PreparedEntryUpdate,
  ): Promise<boolean> {
    if (!editingEntry) return false

    setErrorMessage(null)
    setSuccessMessage(null)
    clearOperationFailure()
    setIsEditingEntry(true)

    const closeResult = await fetchClosedAt(shopId, editingEntry.business_date)

    if (closeResult.error) {
      console.error('No se pudo verificar el estado de la caja.', closeResult.error)
      setErrorMessage(
        'No pudimos verificar si la caja está abierta. Intentá nuevamente.',
      )
      reportOperationFailure(
        'No pudimos verificar si la caja está abierta. Los cambios siguen en pantalla.',
      )
      setIsEditingEntry(false)
      return false
    }

    if (closeResult.closedAt) {
      if (editingEntry.business_date === today)
        setClosedAt(closeResult.closedAt)
      setErrorMessage('Caja cerrada. No se puede editar el movimiento.')
      setIsEditingEntry(false)
      return false
    }

    try {
      await updateEntry({
        entryId: editingEntry.id,
        shopId,
        input,
      })
    } catch (error) {
      console.error('No se pudo editar el movimiento.', error)
      setErrorMessage(
        'No pudimos guardar los cambios. Revisá internet e intentá de nuevo.',
      )
      reportOperationFailure(
        'No pudimos guardar los cambios. Todos los datos siguen en el editor.',
      )
      setIsEditingEntry(false)
      return false
    }

    const result = await fetchCashDay(shopId, today)

    if (result.error) {
      console.error('El movimiento se editó, pero no se pudo actualizar la lista.', result.error)
      setErrorMessage(
        'El movimiento se editó, pero no pudimos actualizar la lista. Tocá Actualizar.',
      )
    } else {
      setEntries(result.entries)
      setClosedAt(result.closedAt)
      setSuccessMessage('Movimiento editado correctamente.')
      clearOperationFailure()
    }

    setEditingEntry(null)
    setIsEditingEntry(false)
    return true
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Caja del día</h1>
          <p className="mt-1 capitalize text-stone-600">{formattedDate}</p>
        </div>
        <button
          className="min-h-11 self-start rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-wait disabled:opacity-60 sm:self-auto"
          disabled={isLoading || isRefreshing}
          onClick={handleRefresh}
          type="button"
        >
          {isRefreshing ? 'Actualizando…' : 'Actualizar'}
        </button>
      </header>

      {closedAt ? (
        <div
          className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950"
          role="status"
        >
          <p className="font-black">Caja cerrada</p>
          <p className="mt-1 text-sm leading-6">
            El día ya fue cerrado. Podés consultar los movimientos y totales,
            pero no registrar ni anular.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-800 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{errorMessage}</span>
          <button
            className="min-h-11 self-start rounded-xl border border-red-300 bg-white px-4 font-bold text-red-800 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:self-auto"
            disabled={isLoading || isRefreshing}
            onClick={handleRefresh}
            type="button"
          >
            Reintentar
          </button>
        </div>
      ) : null}

      {successMessage ? (
        <p
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-900"
          aria-live="polite"
          role="status"
        >
          {successMessage}
        </p>
      ) : null}

      {isLoading ? (
        <CashDaySkeleton />
      ) : (
        <>
          <div className="grid items-start gap-6 md:grid-cols-[minmax(19rem,0.9fr)_minmax(0,1.1fr)] lg:grid-cols-[minmax(20rem,0.9fr)_minmax(0,1.35fr)]">
            <CashEntryForm
              isClosed={Boolean(closedAt)}
              isSubmitting={isSubmitting}
              onSubmit={handleCreateEntry}
            />
            <CashDaySummary summary={summary} />
          </div>

          <CashMovementList
            editingEntryId={isEditingEntry ? editingEntry?.id : null}
            entries={entries}
            isClosed={Boolean(closedAt)}
            onEdit={setEditingEntry}
            onVoid={handleVoidEntry}
            voidingEntryId={voidingEntryId}
          />

          {editingEntry ? (
            <EntryEditor
              entry={editingEntry}
              isSaving={isEditingEntry}
              maxDate={today}
              onCancel={() => setEditingEntry(null)}
              onSave={handleUpdateEntry}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

function CashDaySkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando caja del día" className="space-y-4">
      <div className="h-72 animate-pulse rounded-3xl bg-stone-200" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
        <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
        <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
      </div>
    </div>
  )
}

interface CashDayResult {
  entries: CashEntry[]
  closedAt: string | null
  error: unknown | null
}

async function fetchCashDay(
  shopId: string,
  businessDate: string,
): Promise<CashDayResult> {
  const [entriesResult, closeResult] = await Promise.all([
    supabase
      .from('entries')
      .select(
        'id, business_date, kind, amount_cents, payment_method, category, sales_channel, note, occurred_at, voided_at, void_reason',
      )
      .eq('shop_id', shopId)
      .eq('business_date', businessDate)
      .order('occurred_at', { ascending: false }),
    fetchClosedAt(shopId, businessDate),
  ])

  if (entriesResult.error || closeResult.error)
    return {
      entries: [],
      closedAt: null,
      error: entriesResult.error ?? closeResult.error,
    }

  return {
    entries: entriesResult.data,
    closedAt: closeResult.closedAt,
    error: null,
  }
}

interface ClosedAtResult {
  closedAt: string | null
  error: unknown | null
}

async function fetchClosedAt(
  shopId: string,
  businessDate: string,
): Promise<ClosedAtResult> {
  const { data, error } = await supabase
    .from('daily_closes')
    .select('closed_at')
    .eq('shop_id', shopId)
    .eq('business_date', businessDate)
    .maybeSingle()

  return {
    closedAt: data?.closed_at ?? null,
    error,
  }
}
