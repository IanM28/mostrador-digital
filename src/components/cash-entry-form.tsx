import { useState, type FormEvent } from 'react'
import {
  isCashPaymentMethod,
  shopConfig,
} from '../config/shopConfig'
import {
  calculateChange,
  type ChangeCalculation,
} from '../domain/change-calculator'
import type { EntryKind, ExpenseCategory, PaymentMethod, SalesChannel } from '../domain/cash-day-summary'
import { formatBusinessDate } from '../lib/date-format'
import type { EntryCreateInput } from '../lib/entries'
import { formatCents, parsePesosToCents } from '../lib/money'

interface CashEntryFormProps {
  businessDate?: string
  description?: string
  isClosed: boolean
  isSubmitting: boolean
  requiresJustification?: boolean
  title?: string
  onSubmit: (
    input: EntryCreateInput,
    context: { justification: string | null },
  ) => Promise<boolean>
}

export function CashEntryForm({
  businessDate,
  description = 'Cargá el monto y guardalo en pocos pasos.',
  isClosed,
  isSubmitting,
  requiresJustification = false,
  title = 'Registrar movimiento',
  onSubmit,
}: CashEntryFormProps) {
  const [kind, setKind] = useState<EntryKind>(shopConfig.defaultEntryKind)
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>(shopConfig.defaultPaymentMethod)
  const [salesChannel, setSalesChannel] =
    useState<SalesChannel>(shopConfig.defaultSalesChannel)
  const [category, setCategory] = useState<ExpenseCategory | null>(null)
  const [note, setNote] = useState('')
  const [justification, setJustification] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isChangeCalculatorOpen, setIsChangeCalculatorOpen] = useState(false)
  const [paidAmount, setPaidAmount] = useState('')

  const parsedAmountCents = parsePesosToCents(amount)
  const formattedAmount =
    parsedAmountCents && parsedAmountCents > 0
      ? formatCents(parsedAmountCents)
      : '$0'

  function handleKindChange(nextKind: EntryKind) {
    setKind(nextKind)
    setValidationError(null)

    if (nextKind === shopConfig.defaultEntryKind) return

    setIsChangeCalculatorOpen(false)
    setPaidAmount('')
  }

  function handlePaymentMethodChange(nextPaymentMethod: PaymentMethod) {
    setPaymentMethod(nextPaymentMethod)

    if (isCashPaymentMethod(nextPaymentMethod)) return

    setIsChangeCalculatorOpen(false)
    setPaidAmount('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError(null)

    if (!parsedAmountCents || parsedAmountCents <= 0) {
      setValidationError('Ingresá un monto mayor a cero.')
      return
    }

    if (kind === 'egreso' && !category) {
      setValidationError('Elegí una categoría para el egreso.')
      return
    }

    const trimmedNote = note.trim()
    const trimmedJustification = justification.trim()

    if (trimmedNote.length > shopConfig.noteMaxLength) {
      setValidationError(
        `El detalle no puede superar los ${shopConfig.noteMaxLength} caracteres.`,
      )
      return
    }

    if (requiresJustification && !trimmedJustification) {
      setValidationError('Escribí una justificación para guardar el movimiento.')
      return
    }

    if (trimmedJustification.length > shopConfig.noteMaxLength) {
      setValidationError(
        `La justificación no puede superar los ${shopConfig.noteMaxLength} caracteres.`,
      )
      return
    }

    const wasSaved = await onSubmit(
      {
        kind,
        amountCents: parsedAmountCents,
        paymentMethod,
        category: kind === 'egreso' ? category : null,
        salesChannel: kind === 'venta' ? salesChannel : null,
        note:
          (kind === 'egreso' || requiresJustification) && trimmedNote
            ? trimmedNote
            : null,
      },
      {
        justification: trimmedJustification || null,
      },
    )

    if (!wasSaved) return

    setAmount('')
    setNote('')
    setJustification('')
    setPaidAmount('')
    setIsChangeCalculatorOpen(false)
  }

  return (
    <section
      aria-labelledby="new-entry-title"
      className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight" id="new-entry-title">
            {title}
          </h2>
          <p className="mt-1 text-sm text-stone-600">{description}</p>
        </div>
        <output
          aria-label="Monto ingresado"
          className="shrink-0 text-xl font-black tabular-nums text-[var(--color-brand)]"
        >
          {formattedAmount}
        </output>
      </div>

      <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
        {businessDate ? (
          <div className="rounded-2xl bg-stone-100 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Fecha del movimiento
            </p>
            <p className="mt-1 font-black capitalize text-stone-900">
              {formatBusinessDate(businessDate, { dateStyle: 'full' })}
            </p>
          </div>
        ) : null}

        <fieldset disabled={isClosed || isSubmitting}>
          <legend className={labelClasses}>Tipo</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {entryKinds.map((entryKind) => (
              <label className={choiceLabelClasses} key={entryKind}>
                <input
                  checked={kind === entryKind}
                  className="peer sr-only"
                  name="entry-kind"
                  onChange={() => handleKindChange(entryKind)}
                  type="radio"
                  value={entryKind}
                />
                <span className={choiceContentClasses}>
                  {shopConfig.entryKindLabels[entryKind]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className={labelClasses}>Monto en pesos</span>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg font-bold text-stone-500">
              $
            </span>
            <input
              aria-describedby={validationError ? 'entry-validation-error' : undefined}
              autoComplete="off"
              className={`${inputClasses} pl-9 text-xl font-bold tabular-nums`}
              disabled={isClosed || isSubmitting}
              inputMode="decimal"
              maxLength={12}
              onChange={(event) => {
                setAmount(event.target.value)
                setValidationError(null)
              }}
              placeholder="0"
              value={amount}
            />
          </div>
        </label>

        {kind === 'venta' ? (
          <fieldset disabled={isClosed || isSubmitting}>
            <legend className={labelClasses}>Canal de venta</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {shopConfig.salesChannels.map((channel) => (
                <label className={choiceLabelClasses} key={channel}>
                  <input
                    checked={salesChannel === channel}
                    className="peer sr-only"
                    name="sales-channel"
                    onChange={() => setSalesChannel(channel)}
                    type="radio"
                    value={channel}
                  />
                  <span className={channelChoiceContentClasses}>
                    {shopConfig.salesChannelLabels[channel]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <fieldset disabled={isClosed || isSubmitting}>
          <legend className={labelClasses}>Medio de pago</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {shopConfig.paymentMethods.map((method) => (
              <label className={choiceLabelClasses} key={method}>
                <input
                  checked={paymentMethod === method}
                  className="peer sr-only"
                  name="payment-method"
                  onChange={() => handlePaymentMethodChange(method)}
                  type="radio"
                  value={method}
                />
                <span className={`${choiceContentClasses} min-h-16`}>
                  {shopConfig.paymentMethodLabels[method]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {kind === 'venta' && isCashPaymentMethod(paymentMethod) ? (
          <ChangeCalculator
            isDisabled={isClosed || isSubmitting}
            isOpen={isChangeCalculatorOpen}
            onOpenChange={setIsChangeCalculatorOpen}
            onPaidAmountChange={setPaidAmount}
            paidAmount={paidAmount}
            totalCents={parsedAmountCents}
          />
        ) : null}

        {kind === 'egreso' ? (
          <fieldset disabled={isClosed || isSubmitting}>
            <legend className={labelClasses}>Categoría</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {shopConfig.expenseCategories.map((expenseCategory) => (
                <label className={choiceLabelClasses} key={expenseCategory}>
                  <input
                    checked={category === expenseCategory}
                    className="peer sr-only"
                    name="expense-category"
                    onChange={() => {
                      setCategory(expenseCategory)
                      setValidationError(null)
                    }}
                    type="radio"
                    value={expenseCategory}
                  />
                  <span className={choiceContentClasses}>
                    {shopConfig.expenseCategoryLabels[expenseCategory]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {kind === 'egreso' || requiresJustification ? (
          <label className="block">
            <span className={labelClasses}>Nota o detalle (opcional)</span>
            <textarea
              className={`${inputClasses} mt-2 min-h-24 resize-y`}
              disabled={isClosed || isSubmitting}
              maxLength={shopConfig.noteMaxLength}
              onChange={(event) => setNote(event.target.value)}
              placeholder={shopConfig.copy.expenseNotePlaceholder}
              value={note}
            />
            <span className="mt-1 block text-right text-xs text-stone-500">
              {note.length}/{shopConfig.noteMaxLength}
            </span>
          </label>
        ) : null}

        {requiresJustification ? (
          <label className="block">
            <span className={labelClasses}>
              {shopConfig.copy.closeAdjustmentReasonLabel}
            </span>
            <textarea
              className={`${inputClasses} mt-2 min-h-24 resize-y`}
              disabled={isClosed || isSubmitting}
              maxLength={shopConfig.noteMaxLength}
              onChange={(event) => {
                setJustification(event.target.value)
                setValidationError(null)
              }}
              placeholder={shopConfig.copy.closeAdjustmentReasonPlaceholder}
              value={justification}
            />
            <span className="mt-1 block text-right text-xs text-stone-500">
              {justification.length}/{shopConfig.noteMaxLength}
            </span>
          </label>
        ) : null}

        {validationError ? (
          <p
            className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            id="entry-validation-error"
            role="alert"
          >
            {validationError}
          </p>
        ) : null}

        <button
          className="min-h-14 w-full rounded-2xl bg-[var(--color-brand)] px-5 text-base font-black text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isClosed || isSubmitting}
          type="submit"
        >
          {isClosed
            ? 'Caja cerrada'
            : isSubmitting
              ? 'Guardando…'
              : `Registrar ${shopConfig.entryKindLabels[kind].toLowerCase()}`}
        </button>
      </form>
    </section>
  )
}

interface ChangeCalculatorProps {
  isDisabled: boolean
  isOpen: boolean
  paidAmount: string
  totalCents: number | null
  onOpenChange: (isOpen: boolean) => void
  onPaidAmountChange: (amount: string) => void
}

function ChangeCalculator({
  isDisabled,
  isOpen,
  paidAmount,
  totalCents,
  onOpenChange,
  onPaidAmountChange,
}: ChangeCalculatorProps) {
  const paidCents = parsePesosToCents(paidAmount)
  const hasValidTotal = totalCents !== null && totalCents > 0
  const calculation =
    hasValidTotal && paidCents !== null
      ? calculateChange({ totalCents, paidCents })
      : null

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
      <button
        aria-controls="change-calculator-content"
        aria-expanded={isOpen}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-bold text-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-not-allowed disabled:opacity-50"
        disabled={isDisabled}
        onClick={() => onOpenChange(!isOpen)}
        type="button"
      >
        <span>Calcular cambio</span>
        <span aria-hidden="true" className="text-lg leading-none">
          {isOpen ? '−' : '+'}
        </span>
      </button>

      {isOpen ? (
        <div className="mt-4 border-t border-stone-200 pt-4" id="change-calculator-content">
          <label className="block">
            <span className={labelClasses}>Con cuánto paga ($)</span>
            <input
              aria-describedby={
                !hasValidTotal
                  ? 'change-total-warning'
                  : paidAmount && paidCents === null
                    ? 'change-paid-warning'
                    : calculation
                      ? 'change-result'
                      : undefined
              }
              autoComplete="off"
              className={`${inputClasses} mt-2 text-lg font-bold tabular-nums`}
              disabled={isDisabled}
              inputMode="decimal"
              maxLength={12}
              onChange={(event) => onPaidAmountChange(event.target.value)}
              placeholder="0"
              value={paidAmount}
            />
          </label>

          {!hasValidTotal ? (
            <p
              className="mt-3 text-sm font-medium text-amber-800"
              id="change-total-warning"
              role="status"
            >
              Ingresá un monto mayor a cero para calcular el cambio.
            </p>
          ) : null}

          {hasValidTotal && paidAmount && paidCents === null ? (
            <p
              className="mt-3 text-sm font-medium text-amber-800"
              id="change-paid-warning"
              role="status"
            >
              Ingresá un importe válido.
            </p>
          ) : null}

          {calculation ? (
            <ChangeResult calculation={calculation} />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function ChangeResult({
  calculation,
}: {
  calculation: ChangeCalculation
}) {
  if (calculation.status === 'exact')
    return (
      <p
        className="mt-3 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-black text-emerald-950"
        id="change-result"
        role="status"
      >
        Plata justa. No hay que dar cambio.
      </p>
    )

  if (calculation.status === 'shortfall')
    return (
      <p
        className="mt-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-black text-amber-950"
        id="change-result"
        role="status"
      >
        Faltan {formatCents(calculation.amountCents)}
      </p>
    )

  return (
    <p
      className="mt-3 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-black text-emerald-950"
      id="change-result"
      role="status"
    >
      Cambio a devolver: {formatCents(calculation.amountCents)}
    </p>
  )
}

const entryKinds: readonly EntryKind[] = shopConfig.entryKinds
const labelClasses = 'text-sm font-bold text-stone-800'
const inputClasses =
  'min-h-14 w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-stone-950 outline-none transition placeholder:text-stone-400 focus:border-[var(--color-brand)] focus:ring-3 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-stone-100'
const choiceLabelClasses = 'group relative cursor-pointer'
const choiceContentClasses =
  'flex min-h-12 items-center justify-center rounded-2xl border border-stone-300 bg-white px-3 py-3 text-center text-sm font-bold leading-5 text-stone-700 transition group-hover:border-stone-400 peer-checked:border-[var(--color-brand)] peer-checked:bg-rose-50 peer-checked:text-[var(--color-brand-strong)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-brand)] peer-disabled:cursor-not-allowed peer-disabled:opacity-50'
const channelChoiceContentClasses =
  'flex min-h-12 items-center justify-center rounded-2xl border border-stone-300 bg-white px-3 py-3 text-center text-sm font-bold leading-5 text-stone-700 transition group-hover:border-[var(--color-accent)] peer-checked:border-[var(--color-accent)] peer-checked:bg-[var(--color-accent-soft)] peer-checked:text-amber-950 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-accent)] peer-disabled:cursor-not-allowed peer-disabled:opacity-50'
