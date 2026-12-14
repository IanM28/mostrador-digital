import { useId } from 'react'
import { shopConfig } from '../config/shopConfig'
import type { CashEntry } from '../domain/cash-day-summary'
import { formatMovementDateTime } from '../lib/date-format'
import { formatCents } from '../lib/money'

interface CashMovementListProps {
  entries: CashEntry[]
  isClosed?: boolean
  voidingEntryId?: string | null
  onVoid?: (entryId: string) => Promise<void>
  title?: string
  description?: string
  emptyDescription?: string
  showDate?: boolean
}

export function CashMovementList({
  entries,
  isClosed = false,
  voidingEntryId = null,
  onVoid,
  title = 'Movimientos de hoy',
  description = `Más recientes primero. ${shopConfig.copy.voidedExcludedFromSummary}`,
  emptyDescription = 'Registrá la primera venta o egreso del día.',
  showDate = false,
}: CashMovementListProps) {
  const titleId = useId()

  async function handleVoid(entry: CashEntry) {
    if (!onVoid) return

    const shouldVoid = window.confirm(
      `¿Anular ${shopConfig.entryKindLabels[entry.kind].toLowerCase()} de ${formatCents(entry.amount_cents)}? El movimiento seguirá visible.`,
    )

    if (!shouldVoid) return

    await onVoid(entry.id)
  }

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
          <p className="font-bold text-stone-800">Todavía no hay movimientos.</p>
          <p className="mt-1 text-sm text-stone-500">{emptyDescription}</p>
        </div>
      ) : (
        <ol className="mt-4 space-y-3">
          {entries.map((entry) => {
            const isVoided = Boolean(entry.voided_at)
            const isVoiding = voidingEntryId === entry.id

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

                  {isVoided && entry.void_reason ? (
                    <p className="mt-2 text-xs text-stone-500">
                      Motivo: {entry.void_reason}
                    </p>
                  ) : null}

                  {!isVoided && onVoid ? (
                    <div className="mt-4 flex justify-end border-t border-stone-200 pt-3">
                      <button
                        className="min-h-11 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isClosed || isVoiding || Boolean(voidingEntryId)}
                        onClick={() => handleVoid(entry)}
                        type="button"
                      >
                        {isVoiding
                          ? 'Anulando…'
                          : isClosed
                            ? 'Caja cerrada'
                            : 'Anular'}
                      </button>
                    </div>
                  ) : null}
                </article>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
