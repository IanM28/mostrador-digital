import { useId, useState, type FormEvent } from 'react'
import { shopConfig } from '../config/shopConfig'
import type { CashEntry } from '../domain/cash-day-summary'
import { prepareVoidReason } from '../domain/entry-mutations'
import { formatMovementDateTime } from '../lib/date-format'
import { formatCents } from '../lib/money'

interface CashMovementListProps {
  entries: CashEntry[]
  editingEntryId?: string | null
  isClosed?: boolean
  voidingEntryId?: string | null
  onEdit?: (entry: CashEntry) => void
  onVoid?: (entryId: string, reason: string | null) => Promise<boolean>
  title?: string
  description?: string
  emptyTitle?: string
  emptyDescription?: string
  showDate?: boolean
}

export function CashMovementList({
  entries,
  editingEntryId = null,
  isClosed = false,
  voidingEntryId = null,
  onEdit,
  onVoid,
  title = 'Movimientos de hoy',
  description = `Más recientes primero. ${shopConfig.copy.voidedExcludedFromSummary}`,
  emptyTitle = shopConfig.copy.cashDayEmptyTitle,
  emptyDescription = shopConfig.copy.cashDayEmptyDescription,
  showDate = false,
}: CashMovementListProps) {
  const titleId = useId()
  const [entryToVoid, setEntryToVoid] = useState<CashEntry | null>(null)

  return (
    <section aria-labelledby={titleId}>
      <div>
        <h2 className="text-xl font-bold tracking-tight" id={titleId}>
          {title}
        </h2>
        <p className="mt-1 text-sm text-stone-600">{description}</p>
      </div>

      {entries.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-dashed border-stone-300 bg-white px-5 py-10 text-center">
          <p className="font-bold text-stone-800">{emptyTitle}</p>
          <p className="mt-1 text-sm text-stone-500">{emptyDescription}</p>
        </div>
      ) : (
        <ol className="mt-4 space-y-3">
          {entries.map((entry) => {
            const isVoided = Boolean(entry.voided_at)
            const isVoiding = voidingEntryId === entry.id
            const isEditing = editingEntryId === entry.id

            return (
              <li
                className={`rounded-3xl border bg-white p-4 shadow-sm sm:p-5 ${
                  isVoided
                    ? 'border-stone-200 bg-stone-100/80 text-stone-500'
                    : 'border-stone-200'
                }`}
                key={entry.id}
              >
                <article>
                  <div className="flex items-start justify-between gap-4">
                    <div className={isVoided ? 'line-through' : undefined}>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-black">
                          {shopConfig.entryKindLabels[entry.kind]}
                        </p>
                        {entry.sales_channel ? (
                          <span className="rounded-full bg-[var(--color-accent-soft)] px-2.5 py-1 text-xs font-bold text-amber-950">
                            {shopConfig.salesChannelLabels[entry.sales_channel]}
                          </span>
                        ) : null}
                        {entry.source === 'close_adjustment' ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-black text-[var(--color-brand-strong)]">
                            {shopConfig.entrySourceLabels.close_adjustment}
                          </span>
                        ) : null}
                        <span className="text-sm text-stone-500">
                          {formatMovementDateTime(entry.occurred_at, showDate)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium">
                        {shopConfig.paymentMethodLabels[entry.payment_method]}
                      </p>
                    </div>

                    <div className="text-right">
                      <p
                        className={`text-lg font-black tabular-nums ${
                          entry.kind === 'egreso' && !isVoided
                            ? 'text-red-700'
                            : ''
                        } ${isVoided ? 'line-through' : ''}`}
                      >
                        {entry.kind === 'egreso' ? '−' : ''}
                        {formatCents(entry.amount_cents)}
                      </p>
                      {isVoided ? (
                        <span className="mt-1 inline-flex rounded-full bg-stone-700 px-2.5 py-1 text-xs font-bold text-white">
                          Anulado
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {entry.category ? (
                    <p className={`mt-3 text-sm ${isVoided ? 'line-through' : ''}`}>
                      <span className="font-bold">Categoría:</span>{' '}
                      {shopConfig.expenseCategoryLabels[entry.category]}
                    </p>
                  ) : null}

                  {entry.note ? (
                    <p
                      className={`mt-2 text-sm leading-6 text-stone-600 ${
                        isVoided ? 'line-through' : ''
                      }`}
                    >
                      {entry.note}
                    </p>
                  ) : null}

                  {entry.source === 'close_adjustment' &&
                  entry.source_reason ? (
                    <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm leading-6 text-[var(--color-brand-strong)]">
                      <span className="font-black">Justificación:</span>{' '}
                      {entry.source_reason}
                    </p>
                  ) : null}

                  {isVoided && entry.void_reason ? (
                    <p className="mt-2 text-xs text-stone-500">
                      Motivo: {entry.void_reason}
                    </p>
                  ) : null}

                  {!isVoided && (onEdit || onVoid) ? (
                    <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-stone-200 pt-3">
                      {onEdit ? (
                        <button
                          className="min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-bold text-stone-800 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={
                            isClosed ||
                            isEditing ||
                            Boolean(editingEntryId) ||
                            Boolean(voidingEntryId)
                          }
                          onClick={() => onEdit(entry)}
                          type="button"
                        >
                          {isEditing ? 'Editando…' : 'Editar'}
                        </button>
                      ) : null}
                      {onVoid ? (
                        <button
                          className="min-h-11 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={
                            isClosed ||
                            isVoiding ||
                            Boolean(voidingEntryId) ||
                            Boolean(editingEntryId)
                          }
                          onClick={() => setEntryToVoid(entry)}
                          type="button"
                        >
                          {isVoiding
                            ? 'Anulando…'
                            : isClosed
                              ? 'Caja cerrada'
                              : 'Anular'}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              </li>
            )
          })}
        </ol>
      )}

      {entryToVoid && onVoid ? (
        <VoidReasonDialog
          entry={entryToVoid}
          isSubmitting={voidingEntryId === entryToVoid.id}
          onCancel={() => setEntryToVoid(null)}
          onConfirm={async (reason) => {
            const wasVoided = await onVoid(entryToVoid.id, reason)
            if (wasVoided) setEntryToVoid(null)
          }}
        />
      ) : null}
    </section>
  )
}

function VoidReasonDialog({
  entry,
  isSubmitting,
  onCancel,
  onConfirm,
}: {
  entry: CashEntry
  isSubmitting: boolean
  onCancel: () => void
  onConfirm: (reason: string | null) => Promise<void>
}) {
  const [reason, setReason] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError(null)

    const prepared = prepareVoidReason({ reason })

    if (prepared.error) {
      setValidationError(prepared.error)
      return
    }

    await onConfirm(prepared.value)
  }

  return (
    <div
      aria-labelledby="void-entry-title"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-end justify-center bg-stone-950/50 p-0 sm:items-center sm:p-6"
      role="dialog"
    >
      <section className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl sm:p-6">
        <h2 className="text-xl font-black tracking-tight" id="void-entry-title">
          Anular movimiento
        </h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          {shopConfig.entryKindLabels[entry.kind]} de{' '}
          {formatCents(entry.amount_cents)}. Seguirá visible y dejará de sumar en
          los totales.
        </p>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm font-bold text-stone-800">
              Motivo (opcional)
            </span>
            <textarea
              autoFocus
              className="mt-2 min-h-24 w-full resize-y rounded-2xl border border-stone-300 bg-white px-4 py-3 text-base text-stone-950 outline-none transition placeholder:text-stone-400 focus:border-red-700 focus:ring-3 focus:ring-red-100 disabled:bg-stone-100"
              disabled={isSubmitting}
              maxLength={shopConfig.noteMaxLength}
              onChange={(event) => {
                setReason(event.target.value)
                setValidationError(null)
              }}
              placeholder="Por ejemplo: carga duplicada"
              value={reason}
            />
            <span className="mt-1 block text-right text-xs text-stone-500">
              {reason.length}/{shopConfig.noteMaxLength}
            </span>
          </label>

          {validationError ? (
            <p
              className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
              role="alert"
            >
              {validationError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              className="min-h-12 rounded-xl border border-stone-300 px-5 font-bold transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700 disabled:opacity-50"
              disabled={isSubmitting}
              onClick={onCancel}
              type="button"
            >
              Cancelar
            </button>
            <button
              className="min-h-12 rounded-xl bg-red-700 px-5 font-black text-white transition hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-wait disabled:opacity-50"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? 'Anulando…' : 'Anular movimiento'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
