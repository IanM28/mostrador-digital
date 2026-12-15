import { useEffect, useRef, useState, type FormEvent } from 'react'
import { shopConfig } from '../config/shopConfig'
import type {
  CashEntry,
  ExpenseCategory,
  PaymentMethod,
} from '../domain/cash-day-summary'
import {
  prepareEntryUpdate,
  type PreparedEntryUpdate,
} from '../domain/entry-mutations'

interface EntryEditorProps {
  entry: CashEntry
  isSaving: boolean
  maxDate: string
  onCancel: () => void
  onSave: (input: PreparedEntryUpdate) => Promise<boolean>
}

export function EntryEditor({
  entry,
  isSaving,
  maxDate,
  onCancel,
  onSave,
}: EntryEditorProps) {
  const [amount, setAmount] = useState(centsToInputValue(entry.amount_cents))
  const [paymentMethod, setPaymentMethod] = useState(entry.payment_method)
  const [category, setCategory] = useState(entry.category)
  const [note, setNote] = useState(entry.note ?? '')
  const [businessDate, setBusinessDate] = useState(entry.business_date)
  const [validationError, setValidationError] = useState<string | null>(null)
  const amountInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    amountInputRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSaving) onCancel()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSaving, onCancel])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidationError(null)

    const prepared = prepareEntryUpdate({
      draft: {
        kind: entry.kind,
        amount,
        paymentMethod,
        category,
        note,
        businessDate,
      },
    })

    if (!prepared.value) {
      setValidationError(prepared.error)
      return
    }

    await onSave(prepared.value)
  }

  return (
    <div
      aria-labelledby="entry-editor-title"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-end justify-center bg-stone-950/50 p-0 sm:items-center sm:p-6"
      role="dialog"
    >
      <section className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-xl font-black tracking-tight"
              id="entry-editor-title"
            >
              Editar {shopConfig.entryKindLabels[entry.kind].toLowerCase()}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              La fecha se guardará al mediodía del día elegido.
            </p>
          </div>
          <button
            aria-label="Cerrar editor"
            className="min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-bold transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:opacity-50"
            disabled={isSaving}
            onClick={onCancel}
            type="button"
          >
            Cerrar
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className={labelClasses}>Monto en pesos</span>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center font-bold text-stone-500">
                $
              </span>
              <input
                autoComplete="off"
                className={`${inputClasses} pl-9 text-lg font-bold tabular-nums`}
                disabled={isSaving}
                inputMode="decimal"
                maxLength={12}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setValidationError(null)
                }}
                ref={amountInputRef}
                value={amount}
              />
            </div>
          </label>

          <fieldset disabled={isSaving}>
            <legend className={labelClasses}>Medio de pago</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {shopConfig.paymentMethods.map((method) => (
                <Choice
                  checked={paymentMethod === method}
                  key={method}
                  label={shopConfig.paymentMethodLabels[method]}
                  name="edit-payment-method"
                  onChange={() => setPaymentMethod(method)}
                  value={method}
                />
              ))}
            </div>
          </fieldset>

          {entry.kind === 'egreso' ? (
            <fieldset disabled={isSaving}>
              <legend className={labelClasses}>Categoría</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {shopConfig.expenseCategories.map((expenseCategory) => (
                  <Choice
                    checked={category === expenseCategory}
                    key={expenseCategory}
                    label={shopConfig.expenseCategoryLabels[expenseCategory]}
                    name="edit-expense-category"
                    onChange={() => setCategory(expenseCategory)}
                    value={expenseCategory}
                  />
                ))}
              </div>
            </fieldset>
          ) : null}

          <label className="block">
            <span className={labelClasses}>Nota (opcional)</span>
            <textarea
              className={`${inputClasses} mt-2 min-h-24 resize-y`}
              disabled={isSaving}
              maxLength={shopConfig.noteMaxLength}
              onChange={(event) => setNote(event.target.value)}
              placeholder={shopConfig.copy.expenseNotePlaceholder}
              value={note}
            />
            <span className="mt-1 block text-right text-xs text-stone-500">
              {note.length}/{shopConfig.noteMaxLength}
            </span>
          </label>

          <label className="block">
            <span className={labelClasses}>Fecha</span>
            <input
              className={`${inputClasses} mt-2`}
              disabled={isSaving}
              max={maxDate}
              onChange={(event) => {
                setBusinessDate(event.target.value)
                setValidationError(null)
              }}
              type="date"
              value={businessDate}
            />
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
              className="min-h-12 rounded-xl border border-stone-300 px-5 font-bold transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:opacity-50"
              disabled={isSaving}
              onClick={onCancel}
              type="button"
            >
              Cancelar
            </button>
            <button
              className="min-h-12 rounded-xl bg-[var(--color-brand)] px-5 font-black text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-wait disabled:opacity-50"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function Choice({
  checked,
  label,
  name,
  value,
  onChange,
}: {
  checked: boolean
  label: string
  name: string
  value: PaymentMethod | ExpenseCategory
  onChange: () => void
}) {
  return (
    <label className="group relative cursor-pointer">
      <input
        checked={checked}
        className="peer sr-only"
        name={name}
        onChange={onChange}
        type="radio"
        value={value}
      />
      <span className={choiceContentClasses}>{label}</span>
    </label>
  )
}

function centsToInputValue(cents: number): string {
  const pesos = Math.floor(cents / 100)
  const remainder = cents % 100

  if (remainder === 0) return pesos.toString()

  return `${pesos},${remainder.toString().padStart(2, '0')}`
}

const labelClasses = 'text-sm font-bold text-stone-800'
const inputClasses =
  'min-h-12 w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-base text-stone-950 outline-none transition placeholder:text-stone-400 focus:border-[var(--color-brand)] focus:ring-3 focus:ring-rose-100 disabled:cursor-not-allowed disabled:bg-stone-100'
const choiceContentClasses =
  'flex min-h-12 items-center justify-center rounded-2xl border border-stone-300 bg-white px-3 py-3 text-center text-sm font-bold leading-5 text-stone-700 transition group-hover:border-stone-400 peer-checked:border-[var(--color-brand)] peer-checked:bg-rose-50 peer-checked:text-[var(--color-brand-strong)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-brand)] peer-disabled:cursor-not-allowed peer-disabled:opacity-50'
